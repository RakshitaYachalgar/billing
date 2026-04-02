-- CreateTable
CREATE TABLE "subscription" (
    "sub_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "cp_id" TEXT,
    "mp_id" TEXT,
    "plan_amount" DECIMAL(12,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "total_days" INTEGER NOT NULL,
    "daily_rate" DECIMAL(12,6) NOT NULL,
    "advance_balance" DECIMAL(12,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_pkey" PRIMARY KEY ("sub_id")
);

-- CreateTable
CREATE TABLE "payment" (
    "payment_id" TEXT NOT NULL,
    "sub_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "payment_method" VARCHAR(50),
    "transaction_id" VARCHAR(150),
    "status" TEXT NOT NULL,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_pkey" PRIMARY KEY ("payment_id")
);

-- CreateTable
CREATE TABLE "invoice" (
    "invoice_id" TEXT NOT NULL,
    "sub_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "period_start" TIMESTAMP(3) NOT NULL,
    "period_end" TIMESTAMP(3) NOT NULL,
    "days_in_period" INTEGER NOT NULL,
    "revenue_amount" DECIMAL(12,2) NOT NULL,
    "gst_amount" DECIMAL(12,2) NOT NULL,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'GENERATED',
    "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoice_pkey" PRIMARY KEY ("invoice_id")
);

-- CreateTable
CREATE TABLE "incentive" (
    "incentive_id" TEXT NOT NULL,
    "sub_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "mp_id" TEXT,
    "cp_id" TEXT,
    "mp_amount" DECIMAL(12,2) NOT NULL,
    "cp_amount" DECIMAL(12,2) NOT NULL,
    "payout_date" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "incentive_pkey" PRIMARY KEY ("incentive_id")
);

-- CreateTable
CREATE TABLE "journal_entry" (
    "je_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "reference_type" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journal_entry_pkey" PRIMARY KEY ("je_id")
);

-- CreateTable
CREATE TABLE "journal_line" (
    "jl_id" TEXT NOT NULL,
    "je_id" TEXT NOT NULL,
    "account" TEXT NOT NULL,
    "debit" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "credit" DECIMAL(12,2) NOT NULL DEFAULT 0,

    CONSTRAINT "journal_line_pkey" PRIMARY KEY ("jl_id")
);

-- CreateTable
CREATE TABLE "tax_config" (
    "tax_id" TEXT NOT NULL,
    "tax_name" TEXT NOT NULL,
    "tax_percent" DECIMAL(65,30) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tax_config_pkey" PRIMARY KEY ("tax_id")
);

-- CreateTable
CREATE TABLE "account_master" (
    "account_id" TEXT NOT NULL,
    "account_code" TEXT NOT NULL,
    "account_type" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "account_master_pkey" PRIMARY KEY ("account_id")
);

-- CreateTable
CREATE TABLE "billing_run_log" (
    "run_id" TEXT NOT NULL,
    "run_date" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_run_log_pkey" PRIMARY KEY ("run_id")
);

-- CreateTable
CREATE TABLE "payout" (
    "payout_id" TEXT NOT NULL,
    "incentive_id" TEXT NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "paid_at" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL,

    CONSTRAINT "payout_pkey" PRIMARY KEY ("payout_id")
);

-- CreateTable
CREATE TABLE "invoice_file" (
    "file_id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "file_url" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoice_file_pkey" PRIMARY KEY ("file_id")
);

-- CreateIndex
CREATE INDEX "subscription_tenant_id_idx" ON "subscription"("tenant_id");

-- CreateIndex
CREATE INDEX "payment_tenant_id_idx" ON "payment"("tenant_id");

-- CreateIndex
CREATE INDEX "payment_sub_id_idx" ON "payment"("sub_id");

-- CreateIndex
CREATE INDEX "invoice_sub_id_idx" ON "invoice"("sub_id");

-- CreateIndex
CREATE UNIQUE INDEX "invoice_tenant_id_period_start_key" ON "invoice"("tenant_id", "period_start");

-- CreateIndex
CREATE INDEX "incentive_tenant_id_idx" ON "incentive"("tenant_id");

-- CreateIndex
CREATE INDEX "incentive_invoice_id_idx" ON "incentive"("invoice_id");

-- CreateIndex
CREATE INDEX "journal_entry_tenant_id_idx" ON "journal_entry"("tenant_id");

-- CreateIndex
CREATE INDEX "journal_line_je_id_idx" ON "journal_line"("je_id");

-- AddForeignKey
ALTER TABLE "payment" ADD CONSTRAINT "payment_sub_id_fkey" FOREIGN KEY ("sub_id") REFERENCES "subscription"("sub_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_sub_id_fkey" FOREIGN KEY ("sub_id") REFERENCES "subscription"("sub_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incentive" ADD CONSTRAINT "incentive_sub_id_fkey" FOREIGN KEY ("sub_id") REFERENCES "subscription"("sub_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_line" ADD CONSTRAINT "journal_line_je_id_fkey" FOREIGN KEY ("je_id") REFERENCES "journal_entry"("je_id") ON DELETE CASCADE ON UPDATE CASCADE;
