-- DropIndex
DROP INDEX "invoice_tenant_id_period_start_key";

-- CreateIndex
CREATE INDEX "incentive_sub_id_idx" ON "incentive"("sub_id");

-- CreateIndex
CREATE INDEX "invoice_tenant_id_idx" ON "invoice"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "invoice_tenant_id_sub_id_period_start_key" ON "invoice"("tenant_id", "sub_id", "period_start");

-- CreateIndex
CREATE INDEX "invoice_file_invoice_id_idx" ON "invoice_file"("invoice_id");

-- CreateIndex
CREATE INDEX "payout_incentive_id_idx" ON "payout"("incentive_id");

-- AddForeignKey
ALTER TABLE "incentive" ADD CONSTRAINT "incentive_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoice"("invoice_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout" ADD CONSTRAINT "payout_incentive_id_fkey" FOREIGN KEY ("incentive_id") REFERENCES "incentive"("incentive_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_file" ADD CONSTRAINT "invoice_file_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoice"("invoice_id") ON DELETE CASCADE ON UPDATE CASCADE;

