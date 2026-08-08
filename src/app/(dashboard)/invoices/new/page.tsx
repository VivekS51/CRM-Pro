'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createInvoiceFromChallanSchema } from '@/lib/validation/schemas';
import { fetchApi } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { z } from 'zod';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';

type FormData = z.infer<typeof createInvoiceFromChallanSchema>;

export default function NewInvoicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const challanId = searchParams.get('challanId');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: challan, isLoading } = useQuery({
    queryKey: ['challan', challanId],
    queryFn: () => fetchApi<any>(`/challans/${challanId}`),
    enabled: !!challanId,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(createInvoiceFromChallanSchema),
    defaultValues: {
      invoiceDate: new Date().toISOString().split('T')[0],
      discountAmount: 0,
    },
  });

  const onSubmit = async (data: FormData) => {
    if (!challanId) return;

    const payload = {
      ...data,
      invoiceDate: data.invoiceDate ? new Date(data.invoiceDate).toISOString() : new Date().toISOString(),
    };

    setIsSubmitting(true);
    try {
      const res = await fetchApi<any>(`/invoices/from-challan/${challanId}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      toast.success('Invoice generated successfully');
      router.push(`/invoices/${res.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate invoice');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!challanId) {
    return <div>Missing Challan ID. You must generate invoices from a confirmed challan.</div>;
  }

  if (isLoading) return <div>Loading challan details...</div>;
  if (!challan) return <div>Challan not found.</div>;
  if (challan.status !== 'CONFIRMED') {
    return <div>Cannot generate invoice. Challan must be in CONFIRMED status. Current status: {challan.status}</div>;
  }

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader
        title="Generate Invoice"
        description={`Creating invoice from Challan #${challan.challanNo}`}
      />

      <div className="grid grid-cols-1 gap-6">
        {/* Summary of what we're invoicing */}
        <Card className="border-slate-800 bg-slate-900/50">
          <CardContent className="pt-6">
            <h3 className="font-medium text-lg mb-4">Challan Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
              <div>
                <p className="text-slate-500">Customer</p>
                <p className="font-medium">{challan.customer.companyName}</p>
              </div>
              <div>
                <p className="text-slate-500">Challan Date</p>
                <p className="font-medium">{format(new Date(challan.issueDate), 'MMM dd, yyyy')}</p>
              </div>
              <div>
                <p className="text-slate-500">Total Items</p>
                <p className="font-medium">{challan.items.length}</p>
              </div>
            </div>
            
            <div className="border rounded-md border-slate-800 overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-950">
                  <tr>
                    <th className="p-2 border-b border-slate-800">Product</th>
                    <th className="p-2 border-b border-slate-800 text-right">Qty</th>
                    <th className="p-2 border-b border-slate-800 text-right">Unit Price</th>
                  </tr>
                </thead>
                <tbody>
                  {challan.items.map((item: any) => (
                    <tr key={item.id} className="border-b border-slate-800/50 last:border-0">
                      <td className="p-2">{item.productSnapshot.name}</td>
                      <td className="p-2 text-right">{item.quantity}</td>
                      <td className="p-2 text-right">${Number(item.productSnapshot.price).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              The total amount will be calculated automatically based on product prices, selected tax rate, and discount.
            </p>
          </CardContent>
        </Card>

        {/* Invoice Settings Form */}
        <Card className="border-slate-800 bg-slate-900/50">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="invoiceDate">Invoice Date</Label>
                  <Input id="invoiceDate" type="date" {...register('invoiceDate')} />
                  {errors.invoiceDate && (
                    <p className="text-xs text-red-500">{errors.invoiceDate.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discountAmount">Global Discount Amount ($)</Label>
                  <Input id="discountAmount" type="number" step="0.01" {...register('discountAmount', { valueAsNumber: true })} />
                  {errors.discountAmount && (
                    <p className="text-xs text-red-500">{errors.discountAmount.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes / Terms (Optional)</Label>
                <Textarea id="notes" {...register('notes')} rows={3} placeholder="Payment terms, bank details..." />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} style={{ backgroundColor: 'var(--accent-primary)' }}>
                  {isSubmitting ? 'Generating...' : 'Generate Invoice'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
