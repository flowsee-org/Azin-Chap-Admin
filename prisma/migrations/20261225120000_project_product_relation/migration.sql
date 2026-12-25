-- Connect portfolio projects to their product (shown on the product page).
ALTER TABLE "PortfolioProject" ADD COLUMN "productId" TEXT;

CREATE INDEX "PortfolioProject_productId_idx" ON "PortfolioProject"("productId");

ALTER TABLE "PortfolioProject"
  ADD CONSTRAINT "PortfolioProject_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
