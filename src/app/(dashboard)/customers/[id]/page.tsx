'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateCustomerSchema } from '@/lib/validation/schemas';
import { fetchApi } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { z } from 'zod';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/loading-skeleton';
import { useQuery } from '@tanstack/react-query';
import React from 'react'; // added to satisfy next/dynamic if needed

type FormData = z.infer<typeof updateCustomerSchema>;

export default function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Next.js 15+ dynamic params
  const { id } = React.use(params);

  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => fetchApi<any>(`/customers/${id}`),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(updateCustomerSchema),
  });

  // Populate form when data loads
  useEffect(() => {
    if (customer) {
      reset({
        companyName: customer.companyName,
        email: customer.email || undefined,
        phone: customer.phone,
        gstNumber: customer.gstNumber || undefined,
        billingAddress: customer.billingAddress,
        shippingAddress: customer.shippingAddress || undefined,
      });
    }
  }, [customer, reset]);

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      await fetchApi(`/customers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      toast.success('Customer updated successfully');
      setIsEditing(false);
      // Optional: invalidate query
    } catch (error: any) {
      toast.error(error.message || 'Failed to update customer');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full max-w-md" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!customer) {
    return <div>Customer not found.</div>;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <PageHeader
        title={customer.companyName}
        description="View and manage customer details."
        actions={
          !isEditing && (
            <Button onClick={() => setIsEditing(true)}>
              Edit Customer
            </Button>
          )
        }
      />

      <Card className="border-slate-800 bg-slate-900/50">
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name *</Label>
                <Input
                  id="companyName"
                  disabled={!isEditing}
                  {...register('companyName')}
                />
                {errors.companyName && (
                  <p className="text-xs text-red-500">{errors.companyName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  disabled={!isEditing}
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-xs text-red-500">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  disabled={!isEditing}
                  {...register('phone')}
                />
                {errors.phone && (
                  <p className="text-xs text-red-500">{errors.phone.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="gstNumber">GST Number</Label>
                <Input id="gstNumber" disabled={!isEditing} {...register('gstNumber')} placeholder="e.g. 29ABCDE1234F1Z5" />
                {errors.gstNumber && (
                  <p className="text-xs text-red-500">{errors.gstNumber.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="billingAddress">Billing Address *</Label>
              <Textarea
                id="billingAddress"
                disabled={!isEditing}
                {...register('billingAddress')}
                rows={3}
              />
              {errors.billingAddress && (
                <p className="text-xs text-red-500">{errors.billingAddress.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="shippingAddress">Shipping Address</Label>
              <Textarea
                id="shippingAddress"
                disabled={!isEditing}
                {...register('shippingAddress')}
                rows={3}
              />
              {errors.shippingAddress && (
                <p className="text-xs text-red-500">{errors.shippingAddress.message}</p>
              )}
            </div>

            {isEditing && (
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditing(false);
                    // reset to original data
                    reset();
                  }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} style={{ backgroundColor: 'var(--accent-primary)' }}>
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
