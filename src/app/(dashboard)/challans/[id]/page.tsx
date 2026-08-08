'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/loading-skeleton';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { format } from 'date-fns';
import { StatusBadge } from '@/components/ui/status-badge';
import { Printer, CheckCircle, XCircle, FileText } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function ChallanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = React.use(params);
  
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const { data: challan, isLoading, refetch } = useQuery({
    queryKey: ['challan', id],
    queryFn: () => fetchApi<any>(`/challans/${id}`),
  });

  const handleConfirm = async () => {
    setIsActionLoading(true);
    try {
      await fetchApi(`/challans/${id}/confirm`, { method: 'POST' });
      toast.success('Challan confirmed and stock deducted');
      setIsConfirmOpen(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || 'Failed to confirm challan');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setIsActionLoading(true);
    try {
      await fetchApi(`/challans/${id}/cancel`, { method: 'POST' });
      toast.success('Challan cancelled');
      setIsCancelOpen(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || 'Failed to cancel challan');
    } finally {
      setIsActionLoading(false);
    }
  };
  
  const generateInvoice = () => {
    router.push(`/invoices/new?challanId=${id}`);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full max-w-md" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!challan) return <div>Challan not found.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 print:m-0 print:max-w-none print:w-full">
      <div className="no-print">
        <PageHeader
          title={`Challan ${challan.challanNo}`}
          description={
            <div className="flex items-center gap-2 mt-2">
              <StatusBadge status={challan.status} />
              <span>Issued on {format(new Date(challan.issueDate), 'MMM dd, yyyy')}</span>
            </div>
          }
          actions={
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
              
              {challan.status === 'DRAFT' && (
                <Button onClick={() => setIsConfirmOpen(true)} className="bg-green-600 hover:bg-green-700 text-white">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm & Deduct Stock
                </Button>
              )}
              
              {challan.status === 'CONFIRMED' && (
                <Button onClick={generateInvoice} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  <FileText className="w-4 h-4 mr-2" />
                  Generate Invoice
                </Button>
              )}
              
              {['DRAFT', 'CONFIRMED'].includes(challan.status) && (
                <Button variant="destructive" onClick={() => setIsCancelOpen(true)}>
                  <XCircle className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
              )}
            </div>
          }
        />
      </div>

      {/* Printable Area */}
      <div className="bg-white text-black p-8 rounded-lg shadow-sm print:shadow-none print:p-0 dark:bg-slate-900/50 dark:text-foreground print:dark:bg-white print:dark:text-black border border-slate-800 print:border-none">
        
        {/* Header */}
        <div className="flex justify-between items-start mb-12">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white print:text-black">DELIVERY CHALLAN</h1>
            <p className="text-slate-500 mt-1">#{challan.challanNo}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold text-slate-900 dark:text-white print:text-black">Date: {format(new Date(challan.issueDate), 'dd/MM/yyyy')}</p>
            <StatusBadge status={challan.status} className="mt-2" />
          </div>
        </div>

        {/* Customer Details */}
        <div className="mb-8 p-4 bg-slate-50 dark:bg-slate-950 print:bg-slate-50 rounded-lg">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Billed To</h3>
          <p className="text-lg font-bold text-slate-900 dark:text-white print:text-black">{challan.customer.companyName}</p>
          {challan.customer.contactPerson && <p className="text-slate-700 dark:text-slate-300 print:text-slate-700">{challan.customer.contactPerson}</p>}
          <p className="text-slate-700 dark:text-slate-300 print:text-slate-700 whitespace-pre-wrap mt-2">{challan.customer.billingAddress}</p>
          <div className="mt-2 text-sm text-slate-600 dark:text-slate-400 print:text-slate-600">
            {challan.customer.phone && <p>Phone: {challan.customer.phone}</p>}
            {challan.customer.email && <p>Email: {challan.customer.email}</p>}
            {challan.customer.gstNumber && <p>GST: {challan.customer.gstNumber}</p>}
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-8 border border-slate-200 dark:border-slate-800 print:border-slate-300 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-900 print:bg-slate-100 text-slate-700 dark:text-slate-300 print:text-slate-700 text-sm">
              <tr>
                <th className="p-3 border-b border-slate-200 dark:border-slate-800 print:border-slate-300 font-semibold">#</th>
                <th className="p-3 border-b border-slate-200 dark:border-slate-800 print:border-slate-300 font-semibold">Product / Description</th>
                <th className="p-3 border-b border-slate-200 dark:border-slate-800 print:border-slate-300 font-semibold text-right">Quantity</th>
              </tr>
            </thead>
            <tbody>
              {challan.items.map((item: any, index: number) => (
                <tr key={item.id} className="border-b border-slate-100 dark:border-slate-800/50 print:border-slate-200 last:border-0">
                  <td className="p-3 text-slate-600 dark:text-slate-400 print:text-slate-700">{index + 1}</td>
                  <td className="p-3">
                    <p className="font-medium text-slate-900 dark:text-white print:text-black">{item.productSnapshot.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">SKU: {item.productSnapshot.sku}</p>
                  </td>
                  <td className="p-3 text-right font-medium text-slate-900 dark:text-white print:text-black">
                    {item.quantity} {item.productSnapshot.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Notes */}
        {challan.notes && (
          <div className="mb-12">
            <h4 className="font-semibold text-slate-900 dark:text-white print:text-black mb-2">Notes</h4>
            <p className="text-slate-700 dark:text-slate-300 print:text-slate-700 text-sm bg-slate-50 dark:bg-slate-950 print:bg-transparent p-3 rounded">{challan.notes}</p>
          </div>
        )}

        {/* Signatures */}
        <div className="flex justify-between items-end mt-24 pt-8 border-t border-slate-200 dark:border-slate-800 print:border-slate-300">
          <div className="text-center w-48">
            <div className="border-b border-slate-400 dark:border-slate-600 print:border-slate-400 mb-2"></div>
            <p className="text-sm text-slate-600 dark:text-slate-400 print:text-slate-600 font-medium">Authorized Signatory</p>
          </div>
          <div className="text-center w-48">
            <div className="border-b border-slate-400 dark:border-slate-600 print:border-slate-400 mb-2"></div>
            <p className="text-sm text-slate-600 dark:text-slate-400 print:text-slate-600 font-medium">Receiver's Signature</p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title="Confirm Challan"
        description="Are you sure you want to confirm this challan? This action will permanently deduct stock for the items included."
        onConfirm={handleConfirm}
        isLoading={isActionLoading}
        confirmText="Yes, confirm & deduct stock"
        variant="default"
      />

      <ConfirmDialog
        open={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        title="Cancel Challan"
        description="Are you sure you want to cancel this challan? If confirmed, stock will be reversed."
        onConfirm={handleCancel}
        isLoading={isActionLoading}
        confirmText="Yes, cancel it"
        variant="destructive"
      />
    </div>
  );
}
