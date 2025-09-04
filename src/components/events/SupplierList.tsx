
import { EventSupplier } from "@/services/eventService";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "./utils";

interface SupplierListProps {
  suppliers: EventSupplier[];
  totalValue: number;
}

const SupplierList = ({ suppliers, totalValue }: SupplierListProps) => {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Fornecedores Contratados</CardTitle>
      </CardHeader>
      <CardContent>
        {suppliers && suppliers.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Serviço</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suppliers.map((supplier) => (
                <TableRow key={supplier.id}>
                  <TableCell className="font-medium">{supplier.supplier_name}</TableCell>
                  <TableCell>{supplier.supplier_service}</TableCell>
                  <TableCell className="text-right">{formatCurrency(supplier.value)}</TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={2} className="font-bold text-right">Total:</TableCell>
                <TableCell className="text-right font-bold">{formatCurrency(totalValue)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        ) : (
          <p className="text-center py-6 text-muted-foreground">Nenhum fornecedor encontrado para este evento.</p>
        )}
      </CardContent>
    </Card>
  );
};

export default SupplierList;
