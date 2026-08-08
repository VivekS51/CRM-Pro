'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createChallanSchema } from '@/lib/validation/schemas';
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
import { Plus, Trash2 } from 'lucide-react';

type FormData = z.infer<typeof createChallanSchema>;

export default function NewChallanPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    fetchApi<any>('/customers/select').then((data) => setCustomers(data || []));
    fetchApi<any>('/products/select').then((data) => setProducts(data?.products || []));
  }, []);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(createChallanSchema),
    defaultValues: {
      items: [{ productId: '', quantity: 1, unitPrice: 0 }],
      challanDate: new Date().toISOString().split('T')[0],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const onSubmit = async (data: FormData) => {
    // Add time component to challanDate to satisfy z.date() if needed, or pass ISO string
    const payload = {
      ...data,
      challanDate: new Date(data.challanDate).toISOString(),
    };

    setIsSubmitting(true);
    try {
      await fetchApi('/challans', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      toast.success('Challan created successfully');
      router.push('/challans');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create challan');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <PageHeader
        title="Create Delivery Challan"
        description="Draft a new challan for product dispatch."
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="border-slate-800 bg-slate-900/50">
          <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="customerId">Customer *</Label>
              <Select
                value={watch('customerId') || ''}
                onValueChange={(val) => setValue('customerId', val || '')}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.companyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.customerId && (
                <p className="text-xs text-red-500">{errors.customerId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="challanDate">Challan Date *</Label>
              <Input
                id="challanDate"
                type="date"
                {...register('challanDate')}
              />
              {errors.challanDate && (
                <p className="text-xs text-red-500">{errors.challanDate?.message}</p>
              )}
            </div>
            
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                {...register('notes')}
                rows={2}
                placeholder="Shipping instructions or internal notes..."
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-foreground">Line Items *</h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ productId: '', quantity: 1, unitPrice: 0 })}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Item
              </Button>
            </div>

            <div className="space-y-4">
              {fields.map((field, index) => (
                <div key={field.id} className="flex items-start gap-4 p-4 border border-slate-800 rounded-lg bg-slate-950/50">
                  <div className="flex-1 space-y-2">
                    <Label>Product</Label>
                    <Select
                      value={watch(`items.${index}.productId`) || ''}
                      onValueChange={(val) => setValue(`items.${index}.productId`, val || '')}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} (Stock: {p.currentStock})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.items?.[index]?.productId && (
                      <p className="text-xs text-red-500">{errors.items[index]?.productId?.message}</p>
                    )}
                  </div>
                  
                  <div className="w-32 space-y-2">
                    <Label>Quantity</Label>
                    <Input
                      type="number"
                      min="1"
                      {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                    />
                    {errors.items?.[index]?.quantity && (
                      <p className="text-xs text-red-500">{errors.items[index]?.quantity?.message}</p>
                    )}
                  </div>
                  
                  <div className="pt-8">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {errors.items && typeof errors.items.message === 'string' && (
                <p className="text-xs text-red-500">{errors.items.message}</p>
              )}
            </div>
          </CardContent>
        </Card>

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
            {isSubmitting ? 'Creating...' : 'Create Draft Challan'}
          </Button>
        </div>
      </form>
    </div>
  );
}
