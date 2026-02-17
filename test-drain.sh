#!/bin/bash
# test-drain.sh - Quick test script for Vercel Drain endpoint

echo "🧪 Testing Vercel Drain endpoint..."
echo ""

# Check if environment variable is set
if [ -z "$DRAIN_SIGNATURE_SECRET" ]; then
  echo "❌ Error: DRAIN_SIGNATURE_SECRET environment variable not set"
  echo "Usage: DRAIN_SIGNATURE_SECRET=your_secret ./test-drain.sh"
  exit 1
fi

# Run TypeScript test script
npx tsx scripts/test-vercel-drain.ts
