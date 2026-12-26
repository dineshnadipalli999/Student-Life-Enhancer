import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { GroupVisibility, Prisma } from "@prisma/client";
import { BadRequestException } from "@nestjs/common";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { CreateGroupDto } from "./dto/create-group.dto";
import { CreateResourceDto } from "./dto/create-resource.dto";

@Injectable()
export class GroupsService {
  constructor(private readonly prisma: PrismaService) {}

  private requireUser(userId?: string): string {
    if (!userId) throw new UnauthorizedException("You must be signed in");
    return userId;
  }

  private async getGroup(id: string) {
    const group = await this.prisma.studyGroup.findUnique({ where: { id } });
    if (!group) throw new NotFoundException("Study group not found");
    return group;
  }

  private async requireAdmin(userId?: string) {
    const id = this.requireUser(userId);
    const user = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) throw new ForbiddenException("Administrator access required");
    return id;
  }

  async adminAll(userId?: string) {
    await this.requireAdmin(userId);
    return this.prisma.studyGroup.findMany({
      include: { owner: { select: { id: true, name: true, email: true } }, _count: { select: { memberships: true, resources: true } } },
      orderBy: { updatedAt: "desc" },
    });
  }

  async adminRemove(id: string, userId?: string) {
    await this.requireAdmin(userId);
    await this.getGroup(id);
    await this.prisma.studyGroup.delete({ where: { id } });
    return { message: "Study group deleted by administrator" };
  }

  private async requireMember(groupId: string, userId?: string) {
    const id = this.requireUser(userId);
    const membership = await this.prisma.groupMembership.findUnique({ where: { groupId_userId: { groupId, userId: id } } });
    if (!membership?.approved) throw new ForbiddenException("You must be an approved group member");
    return { userId: id, membership };
  }

  async discover(userId: string | undefined, search?: string, category?: string) {
    const normalized = search?.trim();
    return this.prisma.studyGroup.findMany({
      where: {
        AND: [{ OR: [{ visibility: GroupVisibility.PUBLIC }, ...(userId ? [{ memberships: { some: { userId, approved: true } } }] : [])] }],
        ...(category?.trim() ? { category: { equals: category.trim(), mode: "insensitive" } } : {}),
        ...(normalized ? { OR: [{ name: { contains: normalized, mode: "insensitive" } }, { subject: { contains: normalized, mode: "insensitive" } }, { description: { contains: normalized, mode: "insensitive" } }] } : {}),
      },
      include: { owner: { select: { id: true, name: true } }, _count: { select: { memberships: true, resources: true } } },
      orderBy: { updatedAt: "desc" },
    });
  }

  async mine(userId?: string) {
    const id = this.requireUser(userId);
    return this.prisma.studyGroup.findMany({
      where: { memberships: { some: { userId: id, approved: true } } },
      include: { owner: { select: { id: true, name: true } }, _count: { select: { memberships: true, resources: true } } },
      orderBy: { updatedAt: "desc" },
    });
  }

  async create(userId: string | undefined, dto: CreateGroupDto) {
    const id = this.requireUser(userId);
    return this.prisma.$transaction(async tx => {
      const group = await tx.studyGroup.create({ data: { ...dto, ownerId: id } });
      await tx.groupMembership.create({ data: { groupId: group.id, userId: id, role: "OWNER" } });
      return group;
    });
  }

  async details(id: string, userId?: string) {
    const group = await this.getGroup(id);
    const requester = userId ? await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } }) : null;
    const isAdmin = Boolean(requester && ["ADMIN", "SUPER_ADMIN"].includes(requester.role));
    const membership = userId ? await this.prisma.groupMembership.findUnique({ where: { groupId_userId: { groupId: id, userId } }, select: { approved: true } }) : null;
    if (!isAdmin && !membership?.approved) return { ...group, owner: await this.prisma.user.findUnique({ where: { id: group.ownerId }, select: { id: true, name: true } }), memberships: [], resources: [] };
    return this.prisma.studyGroup.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true } },
        memberships: { where: { approved: true }, include: { user: { select: { id: true, name: true } } } },
        resources: { include: { creator: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } },
      },
    });
  }

  async update(id: string, userId: string | undefined, dto: Partial<CreateGroupDto>) {
    const group = await this.getGroup(id);
    const requesterId = this.requireUser(userId);
    if (group.ownerId !== requesterId) {
      const requester = await this.prisma.user.findUnique({ where: { id: requesterId }, select: { role: true } });
      if (!requester || !["ADMIN", "SUPER_ADMIN"].includes(requester.role)) throw new ForbiddenException("Only the group owner or an administrator can update it");
    }
    return this.prisma.studyGroup.update({ where: { id }, data: dto });
  }

  async remove(id: string, userId?: string) {
    const group = await this.getGroup(id);
    if (group.ownerId !== this.requireUser(userId)) throw new ForbiddenException("Only the group owner can delete it");
    await this.prisma.studyGroup.delete({ where: { id } });
    return { message: "Study group deleted" };
  }

  async join(id: string, userId?: string) {
    const group = await this.getGroup(id);
    const memberId = this.requireUser(userId);
    const existing = await this.prisma.groupMembership.findUnique({ where: { groupId_userId: { groupId: id, userId: memberId } } });
    if (existing) return existing;
    return this.prisma.groupMembership.create({ data: { groupId: id, userId: memberId, approved: group.visibility === GroupVisibility.PUBLIC } });
  }

  async leave(id: string, userId?: string) {
    const memberId = this.requireUser(userId);
    const membership = await this.prisma.groupMembership.findUnique({ where: { groupId_userId: { groupId: id, userId: memberId } } });
    if (!membership) throw new NotFoundException("Membership not found");
    if (membership.role === "OWNER") throw new ForbiddenException("Transfer ownership before leaving the group");
    await this.prisma.groupMembership.delete({ where: { id: membership.id } });
    return { message: "You left the study group" };
  }

  async addResource(groupId: string, userId: string | undefined, dto: CreateResourceDto, file?: { originalname: string; buffer: Buffer; mimetype: string }) {
    const { userId: creatorId } = await this.requireMember(groupId, userId);
    let url = dto.url?.trim();
    if (file?.buffer?.length) {
      if (dto.type !== "VIDEO" || !file.mimetype.startsWith("video/")) throw new BadRequestException("Only video files can be uploaded as video resources");
      if (file.buffer.length > 200 * 1024 * 1024) throw new BadRequestException("Video files must be 200 MB or smaller");
      const directory = join(__dirname, "..", "..", "uploads", "videos");
      await mkdir(directory, { recursive: true });
      const filename = `${randomUUID()}${extname(file.originalname).toLowerCase() || ".mp4"}`;
      await writeFile(join(directory, filename), file.buffer);
      url = `/uploads/videos/${filename}`;
    }
    return this.prisma.groupResource.create({ data: { ...dto, url, creatorId, groupId, metadata: dto.metadata as Prisma.InputJsonValue | undefined } });
  }

  async updateResource(groupId: string, resourceId: string, userId: string | undefined, dto: Partial<CreateResourceDto>) {
    const { userId: requesterId } = await this.requireMember(groupId, userId);
    const resource = await this.prisma.groupResource.findFirst({ where: { id: resourceId, groupId } });
    if (!resource) throw new NotFoundException("Resource not found");
    if (resource.creatorId !== requesterId) throw new ForbiddenException("Only the resource creator can update it");
    const { metadata, ...rest } = dto;
    return this.prisma.groupResource.update({ where: { id: resourceId }, data: { ...rest, metadata: metadata as Prisma.InputJsonValue | undefined } });
  }

  async deleteResource(groupId: string, resourceId: string, userId?: string) {
    const { userId: requesterId } = await this.requireMember(groupId, userId);
    const resource = await this.prisma.groupResource.findFirst({ where: { id: resourceId, groupId } });
    if (!resource) throw new NotFoundException("Resource not found");
    if (resource.creatorId !== requesterId) throw new ForbiddenException("Only the resource creator can delete it");
    await this.prisma.groupResource.delete({ where: { id: resourceId } });
    return { message: "Resource deleted" };
  }
}
