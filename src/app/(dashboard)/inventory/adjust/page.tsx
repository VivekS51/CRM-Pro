'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { stockAdjustmentSchema } from '@/lib/validation/schemas';
import { fetchApi } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { z } from 'zod';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type FormData = z.infer<typeof stockAdjustmentSchema>;

export default function StockAdjustmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const preselectedProductId = searchParams.get('productId') ?? undefined;


  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      type: 'IN',
      quantity: 1,
    },
  });

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      await fetchApi('/inventory/adjustments', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      toast.success('Stock adjusted successfully');
      router.push('/inventory');
    } catch (error: any) {
      toast.error(error.message || 'Failed to adjust stock');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <PageHeader
        title="Adjust Stock"
        description="Manually record stock in, out, return, or adjustment."
      />

      <Card className="border-slate-800 bg-slate-900/50">
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="productId">Product *</Label>
              <Select
                value={watch('productId') || ''}
                onValueChange={(val) => setValue('productId', val || '')}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.sku}) - Stock: {p.currentStock} {p.unit}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.productId && (
                <p className="text-xs text-red-500">{errors.productId.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="type">Adjustment Type *</Label>
                <Select
                  value={watch('type')}
                  onValueChange={(val: any) => setValue('type', val)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN">Stock In (Purchase/Add)</SelectItem>
                    <SelectItem value="OUT">Stock Out (Usage/Remove)</SelectItem>
                    <SelectItem value="RETURN">Return (Customer Return)</SelectItem>
                    <SelectItem value="ADJUSTMENT">Adjustment (Count Correction)</SelectItem>
                  </SelectContent>
                </Select>
                {errors.type && (
                  <p className="text-xs text-red-500">{errors.type.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  step="0.01"
                  {...register('quantity', { valueAsNumber: true })}
                />
                <p className="text-xs text-muted-foreground" style={{ color: 'var(--text-muted)' }}>
                  Use positive numbers (we will handle addition/subtraction based on type).
                </p>
                {errors.quantity && (
                  <p className="text-xs text-red-500">{errors.quantity.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason / Notes *</Label>
              <Textarea id="reason" {...register('reason')} rows={3} placeholder="Damaged goods, inventory count..." />
              {errors.reason && (
                <p className="text-xs text-red-500">{errors.reason.message}</p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} style={{ backgroundColor: 'var(--accent-primary)' }}>
                {isSubmitting ? 'Processing...' : 'Confirm Adjustment'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
