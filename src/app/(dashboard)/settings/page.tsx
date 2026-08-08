'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { companySettingsSchema } from '@/lib/validation/schemas';
import { fetchApi } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/loading-skeleton';

type FormData = z.infer<typeof companySettingsSchema>;

export default function SettingsPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: settings, isLoading, refetch } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchApi<any>('/settings'),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormData>({
    resolver: zodResolver(companySettingsSchema),
  });

  useEffect(() => {
    if (settings) {
      reset({
        companyName: settings.companyName,
        address: settings.address || undefined,
        city: settings.city || undefined,
        state: settings.state || undefined,
        country: settings.country || 'India',
        postalCode: settings.postalCode || undefined,
        phone: settings.phone || undefined,
        email: settings.email || undefined,
        gstNumber: settings.gstNumber || undefined,
        invoiceFooter: settings.invoiceFooter || undefined,
        logoUrl: settings.logoUrl || undefined,
      });
    }
  }, [settings, reset]);

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      await fetchApi('/settings', {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      toast.success('Settings updated successfully');
      refetch();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update settings');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-2xl">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="System Settings"
        description="Configure company details for invoices and branding."
      />

      <Card className="border-slate-800 bg-slate-900/50">
        <CardHeader>
          <CardTitle>Company Profile</CardTitle>
          <CardDescription className="text-slate-400">
            This information will appear on generated challans and invoices.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name *</Label>
                <Input id="companyName" {...register('companyName')} />
                {errors.companyName && (
                  <p className="text-xs text-red-500">{errors.companyName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Business Address</Label>
                <Textarea id="address" {...register('address')} rows={3} placeholder="123 Street..." />
                {errors.address && (
                  <p className="text-xs text-red-500">{errors.address.message}</p>
                )}
              </div>

              <div className="space-y-2">
              <Label htmlFor="gstNumber">GST Number / Tax ID</Label>
              <Input id="gstNumber" {...register('gstNumber')} placeholder="e.g. US-987654321" />
              {errors.gstNumber && <p className="text-sm text-destructive">{errors.gstNumber.message}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="logoUrl">Logo URL (Optional)</Label>
              <Input id="logoUrl" {...register('logoUrl')} placeholder="https://..." />
              {errors.logoUrl && <p className="text-sm text-destructive">{errors.logoUrl.message}</p>}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="invoiceFooter">Invoice Footer Terms</Label>
              <Textarea 
                id="invoiceFooter" 
                {...register('invoiceFooter')} 
                placeholder="Thank you for your business. Payment is due within 15 days."
                rows={3}
              />
              {errors.invoiceFooter && <p className="text-sm text-destructive">{errors.invoiceFooter.message}</p>}
            </div>
          </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <Button type="submit" disabled={isSubmitting || !isDirty} style={{ backgroundColor: 'var(--accent-primary)' }}>
                {isSubmitting ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
