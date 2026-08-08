'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateProductSchema } from '@/lib/validation/schemas';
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
import React from 'react';

type FormData = z.infer<typeof updateProductSchema>;

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const { id } = React.use(params);

  const { data: product, isLoading, refetch } = useQuery({
    queryKey: ['product', id],
    queryFn: () => fetchApi<any>(`/products/${id}`),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(updateProductSchema),
  });

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        sku: product.sku,
        category: product.category || undefined,
        description: product.description || undefined,
        sellingPrice: Number(product.sellingPrice) || 0,
        unit: product.unit,
        minimumStock: product.minimumStock,
        isActive: product.isActive,
      });
    }
  }, [product, reset]);

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      await fetchApi(`/products/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      toast.success('Product updated successfully');
      setIsEditing(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update product');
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

  if (!product) {
    return <div>Product not found.</div>;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <PageHeader
        title={product.name}
        description={`Current Stock: ${product.currentStock} ${product.unit}`}
        actions={
          !isEditing && (
            <Button onClick={() => setIsEditing(true)}>
              Edit Product
            </Button>
          )
        }
      />

      <Card className="border-slate-800 bg-slate-900/50">
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name *</Label>
                <Input
                  id="name"
                  disabled={!isEditing}
                  {...register('name')}
                />
                {errors.name && (
                  <p className="text-xs text-red-500">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="sku">SKU *</Label>
                <Input
                  id="sku"
                  disabled={!isEditing}
                  {...register('sku')}
                />
                {errors.sku && (
                  <p className="text-xs text-red-500">{errors.sku.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Input
                  id="category"
                  disabled={!isEditing}
                  {...register('category')}
                />
                {errors.category && (
                  <p className="text-xs text-red-500">{errors.category.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="sellingPrice">Price *</Label>
                <Input
                  id="sellingPrice"
                  type="number"
                  step="0.01"
                  disabled={!isEditing}
                  {...register('sellingPrice', { valueAsNumber: true })}
                />
                {errors.sellingPrice && (
                  <p className="text-xs text-red-500">{errors.sellingPrice.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit">Unit *</Label>
                <Input
                  id="unit"
                  disabled={!isEditing}
                  {...register('unit')}
                />
                {errors.unit && (
                  <p className="text-xs text-red-500">{errors.unit.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="minimumStock">Min Stock Level (Alerts) *</Label>
                <Input id="minimumStock" type="number" disabled={!isEditing} {...register('minimumStock', { valueAsNumber: true })} />
                {errors.minimumStock && (
                  <p className="text-xs text-red-500">{errors.minimumStock.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                disabled={!isEditing}
                {...register('description')}
                rows={3}
              />
              {errors.description && (
                <p className="text-xs text-red-500">{errors.description.message}</p>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              <input 
                type="checkbox" 
                id="isActive"
                disabled={!isEditing} 
                {...register('isActive')} 
                className="rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-600"
              />
              <Label htmlFor="isActive" className="cursor-pointer">Active Product</Label>
            </div>

            {isEditing && (
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditing(false);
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
