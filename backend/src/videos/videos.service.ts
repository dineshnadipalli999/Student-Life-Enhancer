import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateVideoDto } from "./dto/create-video.dto";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { BadRequestException } from "@nestjs/common";
@Injectable()
export class VideosService {
  constructor(private readonly prisma: PrismaService) {}
  private async admin(userId?: string) {
    if (!userId) throw new UnauthorizedException("Administrator identity is required");
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) throw new ForbiddenException("Only administrators can manage global videos");
  }
  list(subject?: string, topic?: string, userId?: string) {
    return this.prisma.educationalVideo.findMany({ where: { published: true, ...(subject ? { subject: { contains: subject, mode: "insensitive" } } : {}), ...(topic ? { topic: { contains: topic, mode: "insensitive" } } : {}) }, include: userId ? { progress: { where: { userId } } } : undefined, orderBy: { createdAt: "desc" } });
  }
  async adminList(userId?: string) { await this.admin(userId); return this.prisma.educationalVideo.findMany({ orderBy: { createdAt: "desc" } }); }
  async create(userId: string | undefined, dto: CreateVideoDto, file?: { originalname: string; buffer: Buffer; mimetype: string }) {
    await this.admin(userId);
    let url = dto.url?.trim();
    if (file?.buffer?.length) {
      if (!file.mimetype.startsWith("video/")) throw new BadRequestException("Only video files are supported");
      if (file.buffer.length > 200 * 1024 * 1024) throw new BadRequestException("Video files must be 200 MB or smaller");
      const directory = join(__dirname, "..", "..", "uploads", "videos");
      await mkdir(directory, { recursive: true });
      const filename = `${randomUUID()}${extname(file.originalname).toLowerCase() || ".mp4"}`;
      await writeFile(join(directory, filename), file.buffer);
      url = `/uploads/videos/${filename}`;
    }
    if (!url) throw new BadRequestException("A video URL or file is required");
    return this.prisma.educationalVideo.create({ data: { ...dto, url, createdById: userId! } });
  }
  async update(id: string, userId: string | undefined, dto: Partial<CreateVideoDto>) { await this.admin(userId); if (!await this.prisma.educationalVideo.findUnique({ where: { id } })) throw new NotFoundException("Video not found"); return this.prisma.educationalVideo.update({ where: { id }, data: dto }); }
  async remove(id: string, userId?: string) { await this.admin(userId); const result = await this.prisma.educationalVideo.deleteMany({ where: { id } }); if (!result.count) throw new NotFoundException("Video not found"); return { message: "Video deleted" }; }
  async progress(videoId: string, userId: string | undefined, completed: boolean) { if (!userId) throw new UnauthorizedException("You must be signed in"); return this.prisma.videoProgress.upsert({ where: { userId_videoId: { userId, videoId } }, create: { userId, videoId, completed, completedAt: completed ? new Date() : null }, update: { completed, completedAt: completed ? new Date() : null } }); }
}
