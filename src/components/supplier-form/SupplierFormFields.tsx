
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import CategorySelector from "./CategorySelector";
import { useCNPJMask } from "@/hooks/useCNPJMask";

export interface FormData {
  companyName: string;
  cnpj: string;
  email: string;
  password: string;
  confirmPassword: string;
  contactName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  description: string;
  instagram: string;
  categories: string[];
  termsAccepted: boolean;
}

interface SupplierFormFieldsProps {
  categories: string[];
  onSubmit: (data: FormData) => void;
  loading: boolean;
}

const SupplierFormFields = ({ categories, onSubmit, loading }: SupplierFormFieldsProps) => {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const cnpjMask = useCNPJMask();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue
  } = useForm<FormData>();

  const password = watch("password");
  const cnpjValidation = cnpjMask.getValidationStatus();

  const handleFormSubmit = (data: FormData) => {
    const formData = {
      ...data,
      cnpj: cnpjMask.value,
      categories: selectedCategories,
      termsAccepted
    };
    onSubmit(formData);
  };

  const handleCNPJChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = cnpjMask.handleChange(e.target.value);
    setValue("cnpj", formatted);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="companyName">Nome da Empresa *</Label>
          <Input
            id="companyName"
            {...register("companyName", { required: "Nome da empresa é obrigatório" })}
            className={errors.companyName ? "border-red-500" : ""}
          />
          {errors.companyName && (
            <p className="text-red-500 text-sm">{errors.companyName.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="cnpj">CNPJ da Empresa *</Label>
          <Input
            id="cnpj"
            value={cnpjMask.value}
            onChange={handleCNPJChange}
            placeholder="00.000.000/0000-00"
            className={`${
              cnpjValidation?.isValid === false ? "border-red-500" : 
              cnpjValidation?.isValid === true ? "border-green-500" : ""
            }`}
          />
          {cnpjValidation && (
            <p className={`text-sm ${
              cnpjValidation.isValid ? "text-green-600" : "text-red-500"
            }`}>
              {cnpjValidation.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="email">E-mail *</Label>
          <Input
            id="email"
            type="email"
            {...register("email", { 
              required: "E-mail é obrigatório",
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: "E-mail inválido"
              }
            })}
            className={errors.email ? "border-red-500" : ""}
          />
          {errors.email && (
            <p className="text-red-500 text-sm">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="contactName">Nome do Responsável *</Label>
          <Input
            id="contactName"
            {...register("contactName", { required: "Nome do responsável é obrigatório" })}
            className={errors.contactName ? "border-red-500" : ""}
          />
          {errors.contactName && (
            <p className="text-red-500 text-sm">{errors.contactName.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="password">Senha *</Label>
          <Input
            id="password"
            type="password"
            {...register("password", { 
              required: "Senha é obrigatória",
              minLength: {
                value: 6,
                message: "Senha deve ter pelo menos 6 caracteres"
              }
            })}
            className={errors.password ? "border-red-500" : ""}
          />
          {errors.password && (
            <p className="text-red-500 text-sm">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirmar Senha *</Label>
          <Input
            id="confirmPassword"
            type="password"
            {...register("confirmPassword", { 
              required: "Confirmação de senha é obrigatória",
              validate: value => value === password || "As senhas não coincidem"
            })}
            className={errors.confirmPassword ? "border-red-500" : ""}
          />
          {errors.confirmPassword && (
            <p className="text-red-500 text-sm">{errors.confirmPassword.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">Telefone/WhatsApp *</Label>
        <Input
          id="phone"
          {...register("phone", { required: "Telefone é obrigatório" })}
          placeholder="(11) 99999-9999"
          className={errors.phone ? "border-red-500" : ""}
        />
        {errors.phone && (
          <p className="text-red-500 text-sm">{errors.phone.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="address">Endereço *</Label>
          <Input
            id="address"
            {...register("address", { required: "Endereço é obrigatório" })}
            className={errors.address ? "border-red-500" : ""}
          />
          {errors.address && (
            <p className="text-red-500 text-sm">{errors.address.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="zipCode">CEP *</Label>
          <Input
            id="zipCode"
            {...register("zipCode", { required: "CEP é obrigatório" })}
            placeholder="00000-000"
            className={errors.zipCode ? "border-red-500" : ""}
          />
          {errors.zipCode && (
            <p className="text-red-500 text-sm">{errors.zipCode.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="city">Cidade *</Label>
          <Input
            id="city"
            {...register("city", { required: "Cidade é obrigatória" })}
            className={errors.city ? "border-red-500" : ""}
          />
          {errors.city && (
            <p className="text-red-500 text-sm">{errors.city.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="state">Estado *</Label>
          <Input
            id="state"
            {...register("state", { required: "Estado é obrigatório" })}
            placeholder="SP"
            className={errors.state ? "border-red-500" : ""}
          />
          {errors.state && (
            <p className="text-red-500 text-sm">{errors.state.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descrição da Empresa</Label>
        <Textarea
          id="description"
          {...register("description")}
          placeholder="Descreva brevemente sua empresa e os serviços oferecidos..."
          className="min-h-[100px]"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="instagram">Instagram</Label>
        <Input
          id="instagram"
          {...register("instagram")}
          placeholder="@seuperfil ou https://instagram.com/seuperfil"
        />
      </div>

      <CategorySelector
        categories={categories}
        selectedCategories={selectedCategories}
        onCategoryToggle={(category) => {
          const updated = selectedCategories.includes(category)
            ? selectedCategories.filter(c => c !== category)
            : [...selectedCategories, category];
          setSelectedCategories(updated);
        }}
      />

      <div className="flex items-start space-x-2">
        <Checkbox
          id="terms"
          checked={termsAccepted}
          onCheckedChange={(checked) => setTermsAccepted(checked as boolean)}
        />
        <div className="grid gap-1.5 leading-none">
          <label
            htmlFor="terms"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Aceito os termos de uso e política de privacidade *
          </label>
          <p className="text-xs text-muted-foreground">
            Li e concordo com os{" "}
            <a href="/termos-de-uso" target="_blank" className="text-primary hover:underline">
              termos de uso
            </a>
          </p>
        </div>
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={loading || !cnpjValidation?.isValid}
      >
        {loading ? "Enviando..." : "Cadastrar Fornecedor"}
      </Button>
    </form>
  );
};

export default SupplierFormFields;
