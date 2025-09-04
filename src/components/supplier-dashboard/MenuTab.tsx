
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { MenuItem, PriceRange } from "@/components/event-simulator/types/supplierTypes";
import { EmptyContent } from "./EmptyContent";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Camera, Plus, Trash2, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface MenuTabProps {
  menuItems: MenuItem[];
  supplierEmail?: string;
}

const MENU_CATEGORIES = ["Salgados", "Doces", "Decoração", "Descartáveis"];
const SERVICE_TYPES = ["Churrasco", "Hamburguer", "Pizza", "Salgado", "Outro"];

export const MenuTab = ({ menuItems, supplierEmail }: MenuTabProps) => {
  const [items, setItems] = useState<MenuItem[]>(menuItems);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "Salgados",
    available: true,
    images: [] as string[],
    serviceType: "",
    eventHours: 4,
    priceTiers: [{ minGuests: 10, maxGuests: 30, pricePerPerson: 10 }] as PriceRange[]
  });
  const [newImages, setNewImages] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const toggleAvailability = (id: string) => {
    setItems(items.map(item => 
      item.id === id ? { ...item, available: !item.available } : item
    ));
    toast.success("Status de disponibilidade atualizado!");
  };

  const openAddDialog = () => {
    setEditingItem(null);
    setFormData({
      name: "",
      description: "",
      category: "Salgados",
      available: true,
      images: [],
      serviceType: "",
      eventHours: 4,
      priceTiers: [{ minGuests: 10, maxGuests: 30, pricePerPerson: 10 }]
    });
    setNewImages([]);
    setIsDialogOpen(true);
  };

  const openEditDialog = (item: MenuItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description,
      category: item.category,
      available: item.available,
      images: item.images || [],
      serviceType: item.serviceType || "",
      eventHours: item.eventHours || 4,
      priceTiers: item.priceTiers || [{ minGuests: 10, maxGuests: 30, pricePerPerson: 10 }]
    });
    setNewImages([]);
    setIsDialogOpen(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === "eventHours" ? parseInt(value) || 4 : value
    }));
  };

  const handleSelectChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addPriceTier = () => {
    setFormData(prev => ({
      ...prev,
      priceTiers: [...prev.priceTiers, { minGuests: 10, maxGuests: 30, pricePerPerson: 10 }]
    }));
  };

  const removePriceTier = (index: number) => {
    if (formData.priceTiers.length > 1) {
      setFormData(prev => ({
        ...prev,
        priceTiers: prev.priceTiers.filter((_, i) => i !== index)
      }));
    }
  };

  const updatePriceTier = (index: number, field: keyof PriceRange, value: number) => {
    setFormData(prev => ({
      ...prev,
      priceTiers: prev.priceTiers.map((tier, i) => 
        i === index ? { ...tier, [field]: value } : tier
      )
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    
    const totalImages = formData.images.length + newImages.length;
    const remainingSlots = 3 - totalImages;
    
    if (remainingSlots <= 0) {
      toast.error("Limite de 3 imagens atingido");
      return;
    }
    
    const filesToAdd = Array.from(e.target.files).slice(0, remainingSlots);
    setNewImages(prev => [...prev, ...filesToAdd]);
  };
  
  const removeNewImage = (index: number) => {
    setNewImages(prev => prev.filter((_, i) => i !== index));
  };
  
  const removeExistingImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async () => {
    try {
      if (!formData.name || !formData.description || formData.priceTiers.length === 0) {
        toast.error("Preencha todos os campos obrigatórios");
        return;
      }

      setIsUploading(true);
      
      const imageUrls = newImages.map(file => URL.createObjectURL(file));
      const updatedImages = [...formData.images, ...imageUrls];
      
      if (editingItem) {
        setItems(items.map(item => 
          item.id === editingItem.id ? { 
            ...item, 
            ...formData,
            images: updatedImages,
            priceRanges: formData.priceTiers,
            status: formData.available ? 'available' : 'unavailable',
            price: formData.priceTiers[0]?.pricePerPerson || 0
          } : item
        ));
        toast.success("Item atualizado com sucesso!");
      } else {
        const newItem: MenuItem = {
          id: `menu-${Date.now()}`,
          ...formData,
          images: updatedImages,
          priceRanges: formData.priceTiers,
          status: formData.available ? 'available' : 'unavailable',
          price: formData.priceTiers[0]?.pricePerPerson || 0,
          supplier_email: supplierEmail || ""
        };
        setItems([...items, newItem]);
        toast.success("Item adicionado com sucesso!");
      }

      setIsDialogOpen(false);
    } catch (error) {
      console.error("Error saving menu item:", error);
      toast.error("Erro ao salvar item");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteItem = (id: string) => {
    if (confirm("Tem certeza que deseja excluir este item?")) {
      setItems(items.filter(item => item.id !== id));
      toast.success("Item excluído com sucesso");
    }
  };

  const getPriceRange = (priceTiers: PriceRange[] | undefined) => {
    if (!priceTiers || priceTiers.length === 0) return "R$ 0,00";
    
    const prices = priceTiers.map(tier => tier.pricePerPerson);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    
    if (minPrice === maxPrice) {
      return `R$ ${minPrice.toFixed(2)}`;
    }
    
    return `R$ ${minPrice.toFixed(2)} - R$ ${maxPrice.toFixed(2)}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-lg font-medium">Gerencie seu cardápio:</p>
        <Button className="bg-primary text-white hover:bg-primary/80" onClick={openAddDialog}>
          <Plus className="h-4 w-4 mr-2" /> Adicionar Item
        </Button>
      </div>
      
      <ul className="list-disc pl-6 space-y-2">
        <li>Criar e editar seu cardápio</li>
        <li>Gerenciar itens e status de disponibilidade</li>
        <li>Definir preços por faixa de convidados</li>
        <li>Configurar horas de evento por cardápio</li>
        <li>Adicionar até 3 fotos por item</li>
      </ul>
      
      {items.length === 0 ? (
        <EmptyContent message="Nenhum item no cardápio. Adicione seu primeiro item clicando no botão acima." />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Imagem</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Tipo Serviço</TableHead>
                <TableHead>Preço</TableHead>
                <TableHead>Horas de Evento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Avatar className="h-12 w-12">
                      <AvatarImage 
                        src={item.images?.[0] || item.imageUrl || '/placeholder.svg'} 
                        alt={item.name}
                        className="object-cover"
                      />
                      <AvatarFallback>{item.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{item.description}</TableCell>
                  <TableCell>{item.category}</TableCell>
                  <TableCell>{item.serviceType || "-"}</TableCell>
                  <TableCell>{getPriceRange(item.priceTiers)}</TableCell>
                  <TableCell>{item.eventHours || 4}h</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch 
                        checked={item.available}
                        onCheckedChange={() => toggleAvailability(item.id)}
                      />
                      <span className={`text-sm ${item.available ? 'text-green-600' : 'text-red-600'}`}>
                        {item.available ? 'Disponível' : 'Indisponível'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => openEditDialog(item)}
                      >
                        Editar
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => handleDeleteItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Dialog for adding/editing menu items */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Editar Item" : "Adicionar Novo Item"}</DialogTitle>
            <DialogDescription>
              Preencha as informações do item para {editingItem ? "atualizar" : "adicionar"} ao seu cardápio.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 py-4">
            {/* Image Upload Section */}
            <div className="space-y-4">
              <Label className="text-sm font-medium">
                Imagens do Cardápio (máx. 3)
              </Label>
              
              <div className="grid grid-cols-4 gap-4">
                {formData.images.map((image, index) => (
                  <div key={index} className="relative group aspect-square">
                    <img 
                      src={image} 
                      alt={`Image ${index+1}`} 
                      className="w-full h-full object-cover rounded-lg border-2 border-gray-200" 
                    />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(index)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                
                {newImages.map((file, index) => (
                  <div key={`new-${index}`} className="relative group aspect-square">
                    <img 
                      src={URL.createObjectURL(file)} 
                      alt={`New Image ${index+1}`}
                      className="w-full h-full object-cover rounded-lg border-2 border-gray-200" 
                    />
                    <button
                      type="button"
                      onClick={() => removeNewImage(index)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                
                {(formData.images.length + newImages.length < 3) && (
                  <label className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors">
                    <input
                      type="file"
                      className="hidden"
                      onChange={handleImageUpload}
                      accept="image/*"
                      multiple
                    />
                    <div className="text-center">
                      <Camera className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-xs text-gray-500">Adicionar foto</p>
                    </div>
                  </label>
                )}
              </div>
              
              <p className="text-xs text-gray-500">
                Clique para adicionar fotos do cardápio (máx. 3). Imagens serão exibidas em formato quadrado.
              </p>
            </div>

            {/* Form Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome*</Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Nome do item"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Categoria*</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => handleSelectChange("category", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {MENU_CATEGORIES.map(category => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição*</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Descreva o item"
                required
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="serviceType">Tipo de Serviço</Label>
                <Select
                  value={formData.serviceType}
                  onValueChange={(value) => handleSelectChange("serviceType", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo de serviço" />
                  </SelectTrigger>
                  <SelectContent>
                    {SERVICE_TYPES.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="eventHours">Horas de Evento*</Label>
                <Input
                  id="eventHours"
                  name="eventHours"
                  type="number"
                  min="1"
                  max="24"
                  value={formData.eventHours}
                  onChange={handleInputChange}
                  placeholder="4"
                  required
                />
              </div>
            </div>

            {/* Price Tiers Section */}
            <div className="space-y-4">
              <Label className="text-sm font-medium">
                Preços por Faixas de Convidados*
              </Label>
              
              <div className="space-y-3">
                {formData.priceTiers.map((tier, index) => (
                  <div key={index} className="flex gap-3 items-end p-4 border rounded-lg">
                    <div className="flex-1">
                      <Label className="text-xs text-gray-600">Mín. Convidados</Label>
                      <Input
                        type="number"
                        min="1"
                        value={tier.minGuests}
                        onChange={(e) => updatePriceTier(index, 'minGuests', parseInt(e.target.value) || 1)}
                        placeholder="10"
                      />
                    </div>
                    <div className="flex-1">
                      <Label className="text-xs text-gray-600">Máx. Convidados</Label>
                      <Input
                        type="number"
                        min="1"
                        value={tier.maxGuests}
                        onChange={(e) => updatePriceTier(index, 'maxGuests', parseInt(e.target.value) || 1)}
                        placeholder="30"
                      />
                    </div>
                    <div className="flex-1">
                      <Label className="text-xs text-gray-600">Preço por Convidado (R$)</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={tier.pricePerPerson}
                        onChange={(e) => updatePriceTier(index, 'pricePerPerson', parseFloat(e.target.value) || 0)}
                        placeholder="10.00"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removePriceTier(index)}
                      disabled={formData.priceTiers.length === 1}
                      className="px-3"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addPriceTier}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Faixa de Preço
                </Button>
              </div>
              
              <p className="text-xs text-gray-500">
                Exemplo: De 10 a 30 convidados = R$ 12,00 por pessoa
              </p>
            </div>

            <div className="flex items-center space-x-3">
              <Switch
                checked={formData.available}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, available: checked }))}
              />
              <Label>Item disponível para venda</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isUploading}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={isUploading}>
              {isUploading ? 'Salvando...' : (editingItem ? "Salvar alterações" : "Adicionar item")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
