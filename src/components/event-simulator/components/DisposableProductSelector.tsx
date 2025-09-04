
import React from "react";
import { DisposableProductSelection } from "./disposables/DisposableProductSelection";
import { DisposableProductWithQuantity } from "../utils/disposableProductsApi";

interface DisposableProductSelectorProps {
  onProductsChange: (products: DisposableProductWithQuantity[]) => void;
  guestCount: number;
}

export const DisposableProductSelector: React.FC<DisposableProductSelectorProps> = ({
  onProductsChange,
  guestCount
}) => {
  const handleSelectionChange = (totalPrice: number, products: DisposableProductWithQuantity[]) => {
    console.log("Disposable products total price:", totalPrice);
    onProductsChange(products);
  };

  return (
    <DisposableProductSelection
      guestCount={guestCount}
      onSelectionChange={handleSelectionChange}
    />
  );
};
