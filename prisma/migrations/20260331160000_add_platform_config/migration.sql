-- CreateTable
CREATE TABLE "platform_config" (
    "config_id" TEXT NOT NULL,
    "gst_percent" DECIMAL(5,2) NOT NULL,
    "payout_delay_days" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_config_pkey" PRIMARY KEY ("config_id")
);
