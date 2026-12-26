import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "../auth/auth.service";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService, private readonly authService: AuthService) {}

  async overview() {
    const [students, admins, applications, opportunities, jobs, internships, partTime, recentOpportunities, quizAttempts] = await Promise.all([
      this.prisma.user.count({ where: { role: "STUDENT" } }),
      this.prisma.user.count({ where: { role: "ADMIN" } }),
      this.prisma.application.count(),
      this.prisma.opportunity.count(),
      this.prisma.opportunity.count({ where: { type: "JOB" } }),
      this.prisma.opportunity.count({ where: { type: "INTERNSHIP" } }),
      this.prisma.opportunity.count({ where: { type: "PART_TIME" } }),
      this.prisma.opportunity.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { _count: { select: { applications: true } } },
      }),
      this.prisma.quizAttempt.findMany({ orderBy: { submittedAt: "desc" }, take: 100, include: { user: { select: { name: true } }, quiz: { select: { title: true } } } }),
    ]);
    return {
      students,
      admins,
      applications,
      opportunities,
      opportunityBreakdown: { jobs, internships, partTime },
      recentOpportunities,
      quizAnalytics: {
        attempts: quizAttempts.length,
        averagePercentage: quizAttempts.length ? Math.round(quizAttempts.reduce((sum, attempt) => sum + (attempt.maxScore ? attempt.score / attempt.maxScore * 100 : 0), 0) / quizAttempts.length) : 0,
        recent: quizAttempts.slice(0, 10).map(attempt => ({ student: attempt.user.name, quiz: attempt.quiz.title, percentage: attempt.maxScore ? Math.round(attempt.score / attempt.maxScore * 100) : 0, submittedAt: attempt.submittedAt })),
      },
    };
  }

  async students(requesterId?: string) {
    await this.requireAdministrator(requesterId);
    return this.prisma.user.findMany({
      where: { role: "STUDENT" },
      select: { id: true, name: true, email: true, role: true, createdAt: true, profile: { select: { degree: true, branch: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async studentAnalytics(requesterId?: string) {
    await this.requireAdministrator(requesterId);
    const students = await this.prisma.user.findMany({
      where: { role: "STUDENT" },
      select: { id: true, name: true, email: true, academicRecords: { orderBy: { occurredAt: "desc" }, take: 20, select: { subject: true, topic: true, kind: true, score: true, maxScore: true, occurredAt: true } } },
      orderBy: { name: "asc" },
    });
    return students.map(student => {
      const total = student.academicRecords.reduce((sum, record) => sum + record.score, 0);
      const max = student.academicRecords.reduce((sum, record) => sum + record.maxScore, 0);
      const percentage = max ? Math.round(total / max * 100) : null;
      return { id: student.id, name: student.name, email: student.email, percentage, status: percentage === null ? "No data" : percentage < 50 ? "High risk" : percentage < 70 ? "Needs attention" : "On track", assessments: student.academicRecords.length, recent: student.academicRecords.slice(0, 5) };
    });
  }

  async admins(requesterId?: string) {
    await this.requireSuperAdmin(requesterId);
    return this.prisma.user.findMany({
      where: { role: "ADMIN" },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
  }

  opportunities() {
    return this.prisma.opportunity.findMany({ orderBy: { createdAt: "desc" } });
  }

  async deleteStudent(id: string, requesterId?: string) {
    await this.requireAdministrator(requesterId);
    const student = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!student) throw new NotFoundException("Student not found");
    if (student.role !== "STUDENT") throw new ForbiddenException("Only student accounts can be deleted");
    return this.prisma.user.delete({ where: { id } });
  }

  async deleteAdmin(id: string, requesterId?: string) {
    await this.requireSuperAdmin(requesterId);
    if (id === requesterId) throw new ForbiddenException("You cannot delete your own account");
    const admin = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!admin) throw new NotFoundException("Administrator not found");
    if (admin.role !== "ADMIN") throw new ForbiddenException("Only administrator accounts can be deleted");
    return this.prisma.user.delete({ where: { id } });
  }

  async resetStudentPassword(id: string, newPassword: string, requesterId?: string) {
    await this.requireAdministrator(requesterId);
    await this.requireTargetRole(id, "STUDENT");
    return this.authService.resetPassword(id, newPassword);
  }

  async resetAdminPassword(id: string, newPassword: string, requesterId?: string) {
    await this.requireSuperAdmin(requesterId);
    if (id === requesterId) throw new ForbiddenException("You cannot reset your own password here");
    await this.requireTargetRole(id, "ADMIN");
    return this.authService.resetPassword(id, newPassword);
  }

  private async requireTargetRole(id: string, role: "STUDENT" | "ADMIN") {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!user) throw new NotFoundException("User not found");
    if (user.role !== role) {
      throw new ForbiddenException(`Only ${role === "STUDENT" ? "student" : "administrator"} accounts can be reset`);
    }
  }

  private async requireAdministrator(requesterId?: string) {
    if (!requesterId) throw new ForbiddenException("Administrator identity is required");
    const requester = await this.prisma.user.findUnique({ where: { id: requesterId }, select: { role: true } });
    if (!requester || !["ADMIN", "SUPER_ADMIN"].includes(requester.role)) {
      throw new ForbiddenException("Only administrators can access this resource");
    }
    return requester;
  }

  private async requireSuperAdmin(requesterId?: string) {
    const requester = await this.requireAdministrator(requesterId);
    if (requester.role !== "SUPER_ADMIN") throw new ForbiddenException("Only super administrators can access this resource");
    return requester;
  }
}
