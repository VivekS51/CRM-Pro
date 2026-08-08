'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/loading-skeleton';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { format } from 'date-fns';
import { StatusBadge } from '@/components/ui/status-badge';
import { Printer, CheckCircle, XCircle } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = React.use(params);
  
  const [isIssueOpen, setIsIssueOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Fetch invoice
  const { data: invoice, isLoading, refetch } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => fetchApi<any>(`/invoices/${id}`),
  });

  // Fetch company settings for invoice header
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchApi<any>('/settings'),
  });

  const handleIssue = async () => {
    setIsActionLoading(true);
    try {
      await fetchApi(`/invoices/${id}/issue`, { method: 'POST' });
      toast.success('Invoice issued successfully');
      setIsIssueOpen(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || 'Failed to issue invoice');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setIsActionLoading(true);
    try {
      await fetchApi(`/invoices/${id}/cancel`, { method: 'POST' });
      toast.success('Invoice cancelled');
      setIsCancelOpen(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || 'Failed to cancel invoice');
    } finally {
      setIsActionLoading(false);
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

  if (!invoice) return <div>Invoice not found.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 print:m-0 print:max-w-none print:w-full">
      <div className="no-print">
        <PageHeader
          title={`Invoice ${invoice.invoiceNo}`}
          description={
            <div className="flex items-center gap-2 mt-2">
              <StatusBadge status={invoice.status} />
              <span>Due on {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}</span>
            </div>
          }
          actions={
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
              
              {invoice.status === 'DRAFT' && (
                <Button onClick={() => setIsIssueOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Issue Invoice
                </Button>
              )}
              
              {['DRAFT', 'ISSUED'].includes(invoice.status) && (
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
      <div className="bg-white text-black p-10 rounded-lg shadow-sm print:shadow-none print:p-0 dark:bg-slate-900/50 dark:text-foreground print:dark:bg-white print:dark:text-black border border-slate-800 print:border-none">
        
        {/* Header */}
        <div className="flex justify-between items-start mb-12">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white print:text-black">INVOICE</h1>
            <p className="text-slate-500 mt-1">#{invoice.invoiceNo}</p>
          </div>
          <div className="text-right max-w-sm">
            <h2 className="font-bold text-lg text-slate-900 dark:text-white print:text-black">
              {settings?.companyName || 'Your Company'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 print:text-slate-600 whitespace-pre-wrap mt-1">
              {settings?.address || 'Company Address\nCity, Country'}
            </p>
            {settings?.taxId && <p className="text-sm text-slate-600 dark:text-slate-400 print:text-slate-600 mt-1">Tax ID: {settings.taxId}</p>}
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          <div className="p-4 bg-slate-50 dark:bg-slate-950 print:bg-slate-50 rounded-lg">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Billed To</h3>
            <p className="text-lg font-bold text-slate-900 dark:text-white print:text-black">{invoice.customer.companyName}</p>
            {invoice.customer.contactPerson && <p className="text-slate-700 dark:text-slate-300 print:text-slate-700">{invoice.customer.contactPerson}</p>}
            <p className="text-slate-700 dark:text-slate-300 print:text-slate-700 whitespace-pre-wrap mt-2">{invoice.customer.billingAddress}</p>
            {invoice.customer.gstNumber && <p className="text-slate-600 dark:text-slate-400 print:text-slate-600 text-sm mt-2">GST: {invoice.customer.gstNumber}</p>}
          </div>
          
          <div className="p-4 bg-slate-50 dark:bg-slate-950 print:bg-slate-50 rounded-lg flex flex-col justify-center">
            <div className="grid grid-cols-2 gap-y-3 text-sm">
              <div className="text-slate-500">Invoice Date:</div>
              <div className="font-medium text-slate-900 dark:text-white print:text-black">{format(new Date(invoice.issueDate), 'MMM dd, yyyy')}</div>
              
              <div className="text-slate-500">Due Date:</div>
              <div className="font-medium text-slate-900 dark:text-white print:text-black">{format(new Date(invoice.dueDate), 'MMM dd, yyyy')}</div>
              
              <div className="text-slate-500">Ref Challan:</div>
              <div className="font-medium text-slate-900 dark:text-white print:text-black">#{invoice.challan?.challanNo || '-'}</div>
              
              <div className="text-slate-500">Status:</div>
              <div className="font-medium">
                <StatusBadge status={invoice.status} />
              </div>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-8 border border-slate-200 dark:border-slate-800 print:border-slate-300 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-900 print:bg-slate-100 text-slate-700 dark:text-slate-300 print:text-slate-700 text-sm">
              <tr>
                <th className="p-3 border-b border-slate-200 dark:border-slate-800 print:border-slate-300 font-semibold">#</th>
                <th className="p-3 border-b border-slate-200 dark:border-slate-800 print:border-slate-300 font-semibold">Item & Description</th>
                <th className="p-3 border-b border-slate-200 dark:border-slate-800 print:border-slate-300 font-semibold text-center">Qty</th>
                <th className="p-3 border-b border-slate-200 dark:border-slate-800 print:border-slate-300 font-semibold text-right">Rate</th>
                <th className="p-3 border-b border-slate-200 dark:border-slate-800 print:border-slate-300 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item: any, index: number) => (
                <tr key={item.id} className="border-b border-slate-100 dark:border-slate-800/50 print:border-slate-200 last:border-0">
                  <td className="p-3 text-slate-600 dark:text-slate-400 print:text-slate-700">{index + 1}</td>
                  <td className="p-3">
                    <p className="font-medium text-slate-900 dark:text-white print:text-black">{item.description}</p>
                  </td>
                  <td className="p-3 text-center text-slate-900 dark:text-white print:text-black">{item.quantity}</td>
                  <td className="p-3 text-right text-slate-900 dark:text-white print:text-black">${Number(item.unitPrice).toFixed(2)}</td>
                  <td className="p-3 text-right font-medium text-slate-900 dark:text-white print:text-black">${Number(item.total).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals & Notes Grid */}
        <div className="grid grid-cols-2 gap-8 mb-12">
          <div>
            {invoice.notes && (
              <div className="mb-6">
                <h4 className="font-semibold text-slate-900 dark:text-white print:text-black mb-2 text-sm uppercase tracking-wider">Notes & Terms</h4>
                <p className="text-slate-700 dark:text-slate-300 print:text-slate-700 text-sm whitespace-pre-wrap">{invoice.notes}</p>
              </div>
            )}
            
            {settings?.invoiceFooter && (
              <div>
                <p className="text-slate-500 text-sm whitespace-pre-wrap">{settings.invoiceFooter}</p>
              </div>
            )}
          </div>
          
          <div className="border border-slate-200 dark:border-slate-800 print:border-slate-300 rounded-lg p-0 overflow-hidden h-min">
            <table className="w-full text-right text-sm">
              <tbody>
                <tr className="border-b border-slate-200 dark:border-slate-800 print:border-slate-300">
                  <td className="p-3 text-slate-600 dark:text-slate-400 print:text-slate-700">Subtotal</td>
                  <td className="p-3 font-medium text-slate-900 dark:text-white print:text-black">${Number(invoice.subtotal).toFixed(2)}</td>
                </tr>
                {Number(invoice.discount) > 0 && (
                  <tr className="border-b border-slate-200 dark:border-slate-800 print:border-slate-300">
                    <td className="p-3 text-slate-600 dark:text-slate-400 print:text-slate-700">Discount</td>
                    <td className="p-3 font-medium text-red-500">-${Number(invoice.discount).toFixed(2)}</td>
                  </tr>
                )}
                {Number(invoice.taxAmount) > 0 && (
                  <tr className="border-b border-slate-200 dark:border-slate-800 print:border-slate-300">
                    <td className="p-3 text-slate-600 dark:text-slate-400 print:text-slate-700">Tax ({Number(invoice.taxRate)}%)</td>
                    <td className="p-3 font-medium text-slate-900 dark:text-white print:text-black">${Number(invoice.taxAmount).toFixed(2)}</td>
                  </tr>
                )}
                <tr className="bg-slate-50 dark:bg-slate-900 print:bg-slate-100">
                  <td className="p-3 font-bold text-slate-900 dark:text-white print:text-black text-base">Total Amount</td>
                  <td className="p-3 font-bold text-slate-900 dark:text-white print:text-black text-base">${Number(invoice.totalAmount).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Signatures */}
        <div className="flex justify-between items-end mt-16 pt-8">
          <div className="text-center w-48"></div>
          <div className="text-center w-48">
            <div className="border-b border-slate-400 dark:border-slate-600 print:border-slate-400 mb-2"></div>
            <p className="text-sm text-slate-600 dark:text-slate-400 print:text-slate-600 font-medium">Authorized Signatory</p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={isIssueOpen}
        onOpenChange={setIsIssueOpen}
        title="Issue Invoice"
        description="Are you sure you want to issue this invoice? It will become final and ready for customer payment."
        onConfirm={handleIssue}
        isLoading={isActionLoading}
        confirmText="Yes, issue invoice"
      />

      <ConfirmDialog
        open={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        title="Cancel Invoice"
        description="Are you sure you want to cancel this invoice? This action cannot be undone."
        onConfirm={handleCancel}
        isLoading={isActionLoading}
        confirmText="Yes, cancel it"
        variant="destructive"
      />
    </div>
  );
}
