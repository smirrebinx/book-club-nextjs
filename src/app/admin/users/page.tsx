import { Suspense } from 'react';

import LoadingSkeleton from '@/components/LoadingSkeleton';
import { requireAdminPage } from '@/lib/auth-helpers';
import connectDB from '@/lib/mongodb';
import User, { isUserRole } from '@/models/User';

import { UserManagementTable } from './UserManagementTable';

import type { UserRole } from '@/models/User';

// Force dynamic rendering - don't pre-render at build time
export const dynamic = 'force-dynamic';

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireAdminPage();

  await connectDB();

  const params = await searchParams;
  const page = Number(params.page) || 1;
  const limit = 20;
  // A repeated ?search= arrives as an array; only accept a single string
  const search = typeof params.search === 'string' ? params.search : '';
  const roleFilter = (params.role as string) || '';
  const statusFilter = (params.status as string) || '';

  // Build query
  interface UserQuery {
    $or?: Array<{ name?: { $regex: string; $options: string }; email?: { $regex: string; $options: string } }>;
    role?: UserRole;
    isApproved?: boolean;
  }
  const query: UserQuery = {};

  if (search) {
    // Escape special regex characters to prevent regex injection / ReDoS
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { name: { $regex: escapedSearch, $options: 'i' } },
      { email: { $regex: escapedSearch, $options: 'i' } },
    ];
  }

  // Allow-list: unknown roles are ignored rather than passed to the query
  if (isUserRole(roleFilter)) {
    query.role = roleFilter;
  }

  if (statusFilter === 'approved') {
    query.isApproved = true;
  } else if (statusFilter === 'pending') {
    query.isApproved = false;
  }

  // Get total count
  const total = await User.countDocuments(query);

  // Get paginated users
  const users = await User.find(query)
    .select('name email role isApproved createdAt')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip((page - 1) * limit)
    .lean();

  // Convert to plain objects
  const usersData = users.map((user) => ({
    _id: user._id.toString(),
    name: user.name || '',
    email: user.email,
    role: user.role,
    isApproved: user.isApproved,
    createdAt: user.createdAt?.toISOString() || new Date().toISOString(),
  }));

  const pagination = {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Användarhantering</h1>
        <p className="text-sm md:text-base text-gray-600 mt-2">
          Godkänn, avvisa och hantera användarroller
        </p>
      </div>

      <Suspense fallback={<LoadingSkeleton variant="table" rows={10} />}>
        <UserManagementTable
          users={usersData}
          pagination={pagination}
          currentSearch={search}
          currentRole={roleFilter}
          currentStatus={statusFilter}
        />
      </Suspense>
    </div>
  );
}
