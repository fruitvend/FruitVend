#!/usr/bin/env tsx

import { db } from "../server/db";
import { feeStructure } from "../shared/schema";
import { eq } from "drizzle-orm";

async function updateFeeStructure() {
  console.log("🔄 Updating FruitVend fee structure...");

  try {
    // First, deactivate all existing fees
    await db.update(feeStructure)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(feeStructure.isActive, true));

    console.log("✅ Deactivated existing fee structure");

    // Insert new optimized fee structure
    const newFees = [
      // 1. SUBSCRIPTION TIERS - Transaction Fees
      {
        feeType: "transaction",
        feeName: "Basic Transaction Fee",
        feeRate: "0.0499", // 4.99%
        fixedFee: "0.30",
        subscriptionTier: "basic",
        description: "Transaction fee for Basic tier: 4.99% + $0.30",
      },
      {
        feeType: "transaction", 
        feeName: "Professional Transaction Fee",
        feeRate: "0.035", // 3.5%
        fixedFee: "0.25",
        subscriptionTier: "professional",
        description: "Transaction fee for Professional tier: 3.5% + $0.25",
      },
      {
        feeType: "transaction",
        feeName: "Premium Transaction Fee",
        feeRate: "0.0199", // 1.99%
        fixedFee: "0.20",
        subscriptionTier: "premium",
        description: "Transaction fee for Premium tier: 1.99% + $0.20 (waived for orders >$50)",
      },

      // 2. PAYMENT PROCESSING FEES
      {
        feeType: "payment_processing",
        feeName: "Credit/Debit Card Processing",
        feeRate: "0.0299", // 2.99%
        fixedFee: "0.30",
        description: "Industry standard credit/debit card processing fee",
      },
      {
        feeType: "payment_processing",
        feeName: "Digital Wallet Processing (Apple/Google Pay)",
        feeRate: "0.015", // 1.5%
        fixedFee: "0.05",
        description: "Discounted processing for Apple Pay, Google Pay, etc.",
      },
      {
        feeType: "payment_processing",
        feeName: "Bank Transfer Processing (ACH)",
        feeRate: "0.005", // 0.5%
        maxFee: "5.00",
        description: "Low-cost ACH bank transfer processing (0.5%, max $5)",
      },

      // 3. LISTING FEES
      {
        feeType: "listing",
        feeName: "Basic Extra Listings",
        fixedFee: "0.50",
        subscriptionTier: "basic",
        description: "$0.50 per listing after 10 free listings per month",
      },
      {
        feeType: "listing",
        feeName: "Professional Extra Listings", 
        fixedFee: "0.25",
        subscriptionTier: "professional",
        description: "$0.25 per listing after 50 free listings per month",
      },
      {
        feeType: "listing",
        feeName: "Premium Unlimited Listings",
        fixedFee: "0.00",
        subscriptionTier: "premium",
        description: "Unlimited free listings for Premium tier",
      },

      // 4. PRIORITY PLACEMENT FEES
      {
        feeType: "premium_feature",
        feeName: "Basic Priority Placement",
        fixedFee: "3.00",
        subscriptionTier: "basic",
        description: "$3 per priority placement",
      },
      {
        feeType: "premium_feature",
        feeName: "Professional Priority Placement",
        fixedFee: "2.00",
        subscriptionTier: "professional",
        description: "5 free priority placements/month, then $2 each",
      },
      {
        feeType: "premium_feature",
        feeName: "Premium Priority Placement",
        fixedFee: "0.00",
        subscriptionTier: "premium",
        description: "Unlimited free priority placement with top-of-page positioning",
      },

      // 5. PAYOUT FEES - Basic Tier
      {
        feeType: "payout",
        feeName: "Basic Standard Payout (3-5 days)",
        fixedFee: "1.50",
        subscriptionTier: "basic",
        description: "$1.50 for standard transfer (3-5 days)",
      },
      {
        feeType: "payout",
        feeName: "Basic Instant Payout",
        feeRate: "0.015", // 1.5%
        fixedFee: "3.00",
        maxFee: "20.00",
        subscriptionTier: "basic",
        description: "Instant transfer: 1.5% + $3 (max $20)",
      },

      // 6. PAYOUT FEES - Professional Tier
      {
        feeType: "payout",
        feeName: "Professional Standard Payout (1-2 days)",
        fixedFee: "0.00",
        subscriptionTier: "professional",
        description: "Free standard transfer (1-2 days)",
      },
      {
        feeType: "payout",
        feeName: "Professional Instant Payout",
        feeRate: "0.01", // 1%
        fixedFee: "2.00",
        maxFee: "15.00",
        subscriptionTier: "professional",
        description: "Instant transfer: 1% + $2 (max $15)",
      },

      // 7. PAYOUT FEES - Premium Tier
      {
        feeType: "payout",
        feeName: "Premium Next-Day Payout",
        fixedFee: "0.00",
        subscriptionTier: "premium",
        description: "Free next-day transfer",
      },
      {
        feeType: "payout",
        feeName: "Premium Instant Payout",
        feeRate: "0.005", // 0.5%
        fixedFee: "1.00",
        maxFee: "10.00",
        subscriptionTier: "premium",
        description: "Instant transfer: 0.5% + $1 (max $10)",
      }
    ];

    // Insert all new fees
    for (const fee of newFees) {
      await db.insert(feeStructure).values(fee);
      console.log(`✅ Added: ${fee.feeName}`);
    }

    console.log("🎉 Successfully updated FruitVend fee structure!");
    console.log("\n📊 New Fee Structure Summary:");
    console.log("• Basic: 4.99% + $0.30, 10 free listings, $3 priority");
    console.log("• Professional: 3.5% + $0.25, 50 free listings, $2 priority");  
    console.log("• Premium: 1.99% + $0.20*, unlimited listings, free priority");
    console.log("• *Premium fixed fee waived for orders >$50");

  } catch (error) {
    console.error("❌ Error updating fee structure:", error);
    process.exit(1);
  }
}

// Run the update
updateFeeStructure().then(() => {
  console.log("✅ Fee structure update completed!");
  process.exit(0);
}).catch((error) => {
  console.error("❌ Fee structure update failed:", error);
  process.exit(1);
});