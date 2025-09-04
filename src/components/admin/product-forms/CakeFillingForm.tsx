import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface CakeFilling {
  id?: string;
  name: string;
  filling_type: string;
  additional_price: number;
  available: boolean;
  order_index?: number;
}

interface CakeFillingFormProps {
  onSubmit: (data: Partial<CakeFilling>) => void;
}

const fillingTypes = [
  'Doce de Leite',
  'Brigadeiro',
  'Beijinho',
  'Nutella',
  'Creme de Chocolate',
  'Creme de Baunilha',
  'Geleia de Frutas',
  'Mousse',
  'Ganache',
  'Frutas'
];

const CakeFillingForm = ({ onSubmit }: CakeFillingFormProps) => {
  const [formData, setFormData] = useState<Partial<CakeFilling>>({
    name: '',
    filling_type: '',
    additional_price: 0,
    available: true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
    // Reset form
    setFormData({
      name: '',
      filling_type: '',
      additional_price: 0,
      available: true
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Nome do Recheio *</Label>
        <Input
          id="name"
          value={formData.name || ''}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Ex: Brigadeiro Gourmet"
          required
        />
      </div>

      <div>
        <Label htmlFor="filling_type">Tipo de Recheio *</Label>
        <Select 
          value={formData.filling_type || ''} 
          onValueChange={(value) => setFormData({ ...formData, filling_type: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione o tipo de recheio" />
          </SelectTrigger>
          <SelectContent>
            {fillingTypes.map((type) => (
              <SelectItem key={type} value={type}>{type}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="price">Preço Adicional (R$)</Label>
        <Input
          id="price"
          type="number"
          step="0.01"
          min="0"
          value={formData.additional_price || 0}
          onChange={(e) => setFormData({ ...formData, additional_price: parseFloat(e.target.value) || 0 })}
        />
      </div>

      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="available"
          checked={formData.available || false}
          onChange={(e) => setFormData({ ...formData, available: e.target.checked })}
        />
        <Label htmlFor="available">Disponível</Label>
      </div>

      <Button type="submit" className="w-full">
        Adicionar Recheio
      </Button>
    </form>
  );
};

export default CakeFillingForm;