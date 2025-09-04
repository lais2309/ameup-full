import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface CakeSize {
  id?: string;
  name: string;
  subtitle?: string;
  serves?: string;
  weight_kg?: number;
  base_price: number;
  order_index?: number;
}

interface CakeSizeFormProps {
  onSubmit: (data: Partial<CakeSize>) => void;
}

const CakeSizeForm = ({ onSubmit }: CakeSizeFormProps) => {
  const [formData, setFormData] = useState<Partial<CakeSize>>({
    name: '',
    subtitle: '',
    serves: '',
    weight_kg: 0,
    base_price: 0
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
    // Reset form
    setFormData({
      name: '',
      subtitle: '',
      serves: '',
      weight_kg: 0,
      base_price: 0
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Nome do Tamanho *</Label>
        <Input
          id="name"
          value={formData.name || ''}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Ex: Pequeno, Médio, Grande"
          required
        />
      </div>

      <div>
        <Label htmlFor="subtitle">Subtítulo</Label>
        <Input
          id="subtitle"
          value={formData.subtitle || ''}
          onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
          placeholder="Ex: Ideal para festas íntimas"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="serves">Serve</Label>
          <Input
            id="serves"
            value={formData.serves || ''}
            onChange={(e) => setFormData({ ...formData, serves: e.target.value })}
            placeholder="Ex: 15-20 pessoas"
          />
        </div>

        <div>
          <Label htmlFor="weight">Peso (kg)</Label>
          <Input
            id="weight"
            type="number"
            step="0.1"
            min="0"
            value={formData.weight_kg || ''}
            onChange={(e) => setFormData({ ...formData, weight_kg: parseFloat(e.target.value) || 0 })}
            placeholder="Ex: 2.5"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="base_price">Preço Base (R$) *</Label>
        <Input
          id="base_price"
          type="number"
          step="0.01"
          min="0"
          value={formData.base_price || 0}
          onChange={(e) => setFormData({ ...formData, base_price: parseFloat(e.target.value) || 0 })}
          required
        />
      </div>

      <Button type="submit" className="w-full">
        Adicionar Tamanho
      </Button>
    </form>
  );
};

export default CakeSizeForm;