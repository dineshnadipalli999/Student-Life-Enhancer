import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Prisma, Quiz } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateQuizDto, QuizQuestion, SubmitQuizDto } from "./dto/create-quiz.dto";

@Injectable()
export class QuizzesService {
  constructor(private readonly prisma: PrismaService) {}
  private async user(userId?: string) { if (!userId) throw new UnauthorizedException("You must be signed in"); const user = await this.prisma.user.findUnique({ where: { id: userId } }); if (!user) throw new UnauthorizedException("User not found"); return user; }
  private questions(value: Prisma.JsonValue): QuizQuestion[] { return Array.isArray(value) ? value as unknown as QuizQuestion[] : []; }
  private correctOptions(question: QuizQuestion) {
    return [...new Set(question.correctOptions?.length ? question.correctOptions : question.correctIndex === undefined ? [] : [question.correctIndex])].sort((a, b) => a - b);
  }
  private safe(quiz: Quiz, attempt?: { answers: Prisma.JsonValue; score: number; maxScore: number; submittedAt: Date }) {
    const questions = this.questions(quiz.questions);
    if (!attempt) return { ...quiz, questions: questions.map(({ correctIndex, explanation, ...question }) => question), completed: false };
    const submittedAnswers = Array.isArray(attempt.answers) ? attempt.answers as Array<{ questionId: string; optionIndex?: number; optionIndexes?: number[] }> : [];
    const answerMap = new Map(submittedAnswers.map(answer => [answer.questionId, answer.optionIndexes?.length ? answer.optionIndexes : answer.optionIndex === undefined ? [] : [answer.optionIndex]]));
    return {
      ...quiz,
      questions: questions.map(({ correctIndex, correctOptions, explanation, ...question }) => ({
        ...question,
        selectedIndexes: answerMap.get(question.id) ?? [],
        correctOptions: this.correctOptions({ ...question, correctIndex, correctOptions }),
        explanation: explanation || null,
      })),
      completed: true,
      completedAttempt: { score: attempt.score, maxScore: attempt.maxScore, percentage: attempt.maxScore ? Math.round(attempt.score / attempt.maxScore * 100) : 0, submittedAt: attempt.submittedAt },
    };
  }
  async list(userId?: string) {
    const user = await this.user(userId);
    const memberships = await this.prisma.groupMembership.findMany({ where: { userId: user.id, approved: true }, select: { groupId: true } });
    const now = new Date();
    const quizzes = await this.prisma.quiz.findMany({ where: { published: true, AND: [{ OR: [{ availableFrom: null }, { availableFrom: { lte: now } }] }, { OR: [{ availableUntil: null }, { availableUntil: { gt: now } }] }], OR: [{ isGlobal: true }, { groupId: { in: memberships.map(item => item.groupId) } }] }, include: { attempts: { where: { userId: user.id }, orderBy: { submittedAt: "desc" }, take: 1 } }, orderBy: { createdAt: "desc" } });
    return quizzes.map(({ attempts, ...quiz }) => this.safe(quiz, attempts[0]));
  }
  async adminList(userId?: string) { await this.admin(userId); return this.prisma.quiz.findMany({ where: { isGlobal: true }, orderBy: { createdAt: "desc" } }); }
  async get(id: string, userId?: string) {
    const user = await this.user(userId);
    const memberships = await this.prisma.groupMembership.findMany({ where: { userId: user.id, approved: true }, select: { groupId: true } });
    const now = new Date();
    const quiz = await this.prisma.quiz.findFirst({ where: { id, published: true, AND: [{ OR: [{ availableFrom: null }, { availableFrom: { lte: now } }] }, { OR: [{ availableUntil: null }, { availableUntil: { gt: now } }] }], OR: [{ isGlobal: true }, { groupId: { in: memberships.map(item => item.groupId) } }] }, include: { attempts: { where: { userId: user.id }, orderBy: { submittedAt: "desc" }, take: 1 } } });
    if (!quiz) throw new NotFoundException("Quiz not found or unavailable");
    const { attempts, ...quizData } = quiz;
    return this.safe(quizData, attempts[0]);
  }
  private async admin(userId?: string) { const user = await this.user(userId); if (!["ADMIN", "SUPER_ADMIN"].includes(user.role)) throw new ForbiddenException("Only administrators can manage global quizzes"); return user; }
  private data(dto: Partial<CreateQuizDto>) {
    const questions = dto.questions || [];
    if (!questions.length || questions.some(item => {
      const correct = this.correctOptions(item);
      return !item.id || !item.prompt?.trim() || item.options.length !== 4 || item.options.some(option => !option?.trim()) || !correct.length || correct.some(index => index < 0 || index > 3) || item.marks <= 0 || (item.mode === "MULTIPLE" ? correct.length < 2 : correct.length !== 1);
    })) throw new ForbiddenException("Each question needs exactly four options, a valid answer, and positive marks");
    const normalized = questions.map(item => ({ ...item, options: item.options.map(option => option.trim()), mode: item.mode === "MULTIPLE" ? "MULTIPLE" : "SINGLE", correctOptions: this.correctOptions(item), correctIndex: undefined }));
    const availableFrom = dto.availableFrom ? new Date(dto.availableFrom) : undefined;
    const availableUntil = dto.availableUntil ? new Date(dto.availableUntil) : undefined;
    const now = new Date();
    now.setSeconds(0, 0);
    if ((availableFrom && Number.isNaN(availableFrom.getTime())) || (availableUntil && Number.isNaN(availableUntil.getTime())) || (availableFrom && availableFrom < now) || (availableUntil && availableUntil < now) || (availableFrom && availableUntil && availableFrom >= availableUntil)) throw new ForbiddenException("Availability dates must be today or later, and the end must be after the start");
    const { availableFrom: _from, availableUntil: _until, ...rest } = dto;
    return { ...rest, availableFrom, availableUntil, questions: normalized as unknown as Prisma.InputJsonValue };
  }
  async createGlobal(userId: string | undefined, dto: CreateQuizDto) { const user = await this.admin(userId); return this.prisma.quiz.create({ data: { ...this.data(dto), title: dto.title.trim(), creatorId: user.id, isGlobal: true } }); }
  async updateGlobal(id: string, userId: string | undefined, dto: Partial<CreateQuizDto>) { await this.admin(userId); if (!await this.prisma.quiz.findFirst({ where: { id, isGlobal: true } })) throw new NotFoundException("Quiz not found"); return this.prisma.quiz.update({ where: { id }, data: dto.questions ? this.data(dto) : dto }); }
  async deleteGlobal(id: string, userId?: string) { await this.admin(userId); const result = await this.prisma.quiz.deleteMany({ where: { id, isGlobal: true } }); if (!result.count) throw new NotFoundException("Quiz not found"); return { message: "Quiz deleted" }; }
  async createGroup(groupId: string, userId: string | undefined, dto: CreateQuizDto) {
    const user = await this.user(userId);
    const member = await this.prisma.groupMembership.findUnique({ where: { groupId_userId: { groupId, userId: user.id } } });
    if (!member?.approved) throw new ForbiddenException("Approved group membership is required");
    return this.prisma.quiz.create({ data: { ...this.data(dto), title: dto.title.trim(), groupId, creatorId: user.id, isGlobal: false } });
  }
  async submit(id: string, userId: string | undefined, dto: SubmitQuizDto) {
    const user = await this.user(userId);
    const quiz = await this.prisma.quiz.findUnique({ where: { id } });
    if (!quiz || !quiz.published) throw new NotFoundException("Quiz not found or unavailable");
    const now = new Date();
    if ((quiz.availableFrom && now < quiz.availableFrom) || (quiz.availableUntil && now >= quiz.availableUntil)) throw new ForbiddenException("This quiz is outside its available time window");
    if (!quiz.isGlobal) { const member = await this.prisma.groupMembership.findUnique({ where: { groupId_userId: { groupId: quiz.groupId!, userId: user.id } } }); if (!member?.approved) throw new ForbiddenException("Group membership is required"); }
    const count = await this.prisma.quizAttempt.count({ where: { quizId: id, userId: user.id } });
    if (count >= quiz.attemptLimit) throw new ForbiddenException("Attempt limit reached");
    const questions = this.questions(quiz.questions);
    const validIds = new Set(questions.map(question => question.id));
    if (dto.answers.some(answer => {
      const question = questions.find(item => item.id === answer.questionId);
      const indexes = answer.optionIndexes?.length ? answer.optionIndexes : answer.optionIndex === undefined ? [] : [answer.optionIndex];
      return !question || !indexes.length || indexes.some(index => !Number.isInteger(index) || index < 0 || index >= question.options.length);
    })) {
      throw new ForbiddenException("One or more submitted answers are invalid");
    }
    const answers = new Map(dto.answers.map(answer => [answer.questionId, answer.optionIndexes?.length ? [...new Set(answer.optionIndexes)].sort((a, b) => a - b) : answer.optionIndex === undefined ? [] : [answer.optionIndex]]));
    let score = 0; const maxScore = questions.reduce((sum, item) => sum + item.marks, 0);
    for (const question of questions) {
      const submitted = answers.get(question.id) || [];
      const expected = this.correctOptions(question);
      if (submitted.length === expected.length && submitted.every((index, position) => index === expected[position])) score += question.marks;
    }
    const attempt = await this.prisma.quizAttempt.create({ data: { quizId: id, userId: user.id, answers: dto.answers as unknown as Prisma.InputJsonValue, score, maxScore } });
    await this.prisma.academicRecord.create({ data: { userId: user.id, subject: quiz.subject || "General", topic: quiz.topic, kind: "QUIZ", score, maxScore } });
    return { id: attempt.id, score, maxScore, percentage: maxScore ? Math.round(score / maxScore * 100) : 0, released: quiz.releaseResults };
  }
  async attempts(id: string, userId?: string) {
    const user = await this.user(userId); const quiz = await this.prisma.quiz.findUnique({ where: { id }, select: { creatorId: true } });
    if (!quiz) throw new NotFoundException("Quiz not found");
    if (quiz.creatorId !== user.id && !["ADMIN", "SUPER_ADMIN"].includes(user.role)) throw new ForbiddenException("You can only view your own attempts");
    return this.prisma.quizAttempt.findMany({ where: { quizId: id, ...(quiz.creatorId === user.id || ["ADMIN", "SUPER_ADMIN"].includes(user.role) ? {} : { userId: user.id }) }, orderBy: { submittedAt: "desc" } });
  }
}
