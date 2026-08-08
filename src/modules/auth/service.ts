import { prisma } from '@/lib/db/prisma';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { AppError } from '@/lib/errors/app-error';
import { Role } from '@prisma/client';

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      role: true,
      isActive: true,
    },
  });

  if (!user) {
    throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('UNAUTHORIZED', 'Your account has been deactivated', 401);
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
  }

  // Create audit log
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
    },
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function createUser(data: {
  name: string;
  email: string;
  password: string;
  role: Role;
}, createdByUserId: string) {
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
  });

  if (existingUser) {
    throw new AppError('DUPLICATE_RESOURCE', 'A user with this email already exists', 409);
  }

  const passwordHash = await hashPassword(data.password);

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash,
      role: data.role,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  // Audit log
  await prisma.auditLog.create({
    data: {
      userId: createdByUserId,
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: user.id,
      metadata: { name: user.name, email: user.email, role: user.role },
    },
  });

  return user;
}

export async function getUsers(params: {
  page: number;
  pageSize: number;
  search?: string;
}) {
  const where: Record<string, unknown> = {};

  if (params.search) {
    where.OR = [
      { name: { contains: params.search, mode: 'insensitive' } },
      { email: { contains: params.search, mode: 'insensitive' } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  return { users, total };
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new AppError('NOT_FOUND', 'User not found', 404);
  }

  return user;
}

export async function updateUser(
  id: string,
  data: { name?: string; role?: Role; isActive?: boolean },
  updatedByUserId: string
) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    throw new AppError('NOT_FOUND', 'User not found', 404);
  }

  const updated = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (data.role && data.role !== user.role) {
    await prisma.auditLog.create({
      data: {
        userId: updatedByUserId,
        action: 'ROLE_CHANGED',
        entityType: 'User',
        entityId: id,
        metadata: { previousRole: user.role, newRole: data.role },
      },
    });
  }

  return updated;
}
