import { ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateAcademicRecordDto } from "./dto/create-academic-record.dto";

@Injectable()
export class AcademicService {
  constructor(private readonly prisma: PrismaService) {}
  private async owner(userId: string, requesterId?: string) {
    if (!requesterId) throw new UnauthorizedException("You must be signed in");
    if (userId !== requesterId) {
      const requester = await this.prisma.user.findUnique({ where: { id: requesterId }, select: { role: true } });
      if (!requester || !["ADMIN", "SUPER_ADMIN"].includes(requester.role)) throw new ForbiddenException("You can only view your own academic data");
    }
  }
  async record(userId: string, requesterId: string | undefined, dto: CreateAcademicRecordDto) {
    await this.owner(userId, requesterId);
    if (dto.score > dto.maxScore) throw new ForbiddenException("Score cannot exceed maximum marks");
    return this.prisma.academicRecord.create({ data: { userId, subject: dto.subject.trim(), topic: dto.topic?.trim(), kind: dto.kind, score: dto.score, maxScore: dto.maxScore, attempts: dto.attempts || 1, occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined } });
  }
  async analysis(userId: string, requesterId?: string) {
    await this.owner(userId, requesterId);
    const records = await this.prisma.academicRecord.findMany({ where: { userId }, orderBy: { occurredAt: "asc" } });
    const byTopic = new Map<string, { score: number; max: number; count: number }>();
    for (const record of records) {
      const key = record.topic?.trim() || record.subject;
      const current = byTopic.get(key) || { score: 0, max: 0, count: 0 };
      byTopic.set(key, { score: current.score + record.score, max: current.max + record.maxScore, count: current.count + 1 });
    }
    const topics = [...byTopic.entries()].map(([topic, value]) => ({ topic, percentage: Math.round(value.score / value.max * 100), assessments: value.count })).sort((a, b) => a.percentage - b.percentage);
    const total = records.reduce((sum, item) => sum + item.score, 0);
    const max = records.reduce((sum, item) => sum + item.maxScore, 0);
    const percentage = max ? Math.round(total / max * 100) : null;
    const risk = percentage === null ? "Insufficient data" : percentage < 50 ? "High" : percentage < 70 ? "Moderate" : "Low";
    return { records, topics, percentage, risk, factors: percentage === null ? ["Add examination, quiz, or assignment results"] : topics.slice(0, 3).map(item => `${item.topic}: ${item.percentage}%`), attendanceUsed: false };
  }
  async recommendations(userId: string, requesterId?: string) {
    const result = await this.analysis(userId, requesterId);
    const weakTopics = result.topics.filter(item => item.percentage < 70).slice(0, 5);
    const videos = await this.prisma.educationalVideo.findMany({ where: { published: true, OR: weakTopics.flatMap(item => [{ topic: { contains: item.topic, mode: "insensitive" as const } }, { subject: { contains: item.topic, mode: "insensitive" as const } }]) }, take: 12, orderBy: { createdAt: "desc" } });
    return { weakTopics, nextSteps: weakTopics.map(item => `Practice ${item.topic} with a quiz and review one lesson this week.`), videos };
  }
  async adminAnalysis(userId: string, requesterId?: string) {
    await this.owner(userId, requesterId);
    const requester = requesterId ? await this.prisma.user.findUnique({ where: { id: requesterId }, select: { role: true } }) : null;
    if (!requester || !["ADMIN", "SUPER_ADMIN"].includes(requester.role)) throw new ForbiddenException("Administrator access required");
    return this.analysis(userId, requesterId);
  }
}
