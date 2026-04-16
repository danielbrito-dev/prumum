'use client';

import { useState } from 'react';
import { Input, Label } from '@prumum/ui';

export interface AddressData {
  zip: string;
  street: string;
  number: string;
  neighborhood: string;
  city: string;
  state: string;
}

const EMPTY_ADDRESS: AddressData = {
  zip: '',
  street: '',
  number: '',
  neighborhood: '',
  city: '',
  state: '',
};

const UF_OPTIONS = [
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
  'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO',
];

/**
 * Campos de endereço reutilizáveis com auto-preenchimento por CEP (ViaCEP).
 *
 * Props:
 *  - value/onChange: dados do endereço
 *  - prefix: usado nos ids (ex: "billing" → id="billing-zip")
 *  - label: título da seção (ex: "Endereço de cobrança")
 */
export function AddressFields({
  value,
  onChange,
  prefix,
  label,
}: {
  value: AddressData;
  onChange: (data: AddressData) => void;
  prefix: string;
  label: string;
}) {
  const [cepLoading, setCepLoading] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);

  function update(field: keyof AddressData, v: string) {
    onChange({ ...value, [field]: v });
  }

  async function fetchCep(raw: string) {
    const clean = raw.replace(/\D/g, '');
    if (clean.length !== 8) return;

    setCepLoading(true);
    setCepError(null);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      const data = await res.json();
      if (!data.erro) {
        onChange({
          ...value,
          zip: maskCep(clean),
          street: data.logradouro || '',
          neighborhood: data.bairro || '',
          city: data.localidade || '',
          state: data.uf || '',
        });
      } else {
        setCepError('CEP não encontrado. Preencha manualmente.');
      }
    } catch {
      setCepError('Erro ao buscar CEP. Verifique sua conexão.');
    } finally {
      setCepLoading(false);
    }
  }

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="text-[13px] font-medium text-[var(--color-text-primary)]">
        {label} *
      </legend>

      <div className="grid gap-4 md:grid-cols-[160px_1fr]">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${prefix}-zip`}>CEP</Label>
          <div className="relative">
            <Input
              id={`${prefix}-zip`}
              placeholder="00000-000"
              required
              value={value.zip}
              onChange={(e) => {
                const masked = maskCep(e.target.value);
                update('zip', masked);
                const clean = masked.replace(/\D/g, '');
                if (clean.length === 8) fetchCep(clean);
              }}
              maxLength={9}
            />
            {cepLoading && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin text-[var(--color-text-tertiary)]" fill="none">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
                  <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </div>
            )}
          </div>
          {cepError && (
            <p className="text-[12px] text-[var(--color-warning-700)]">{cepError}</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${prefix}-street`}>Rua / Logradouro</Label>
          <Input
            id={`${prefix}-street`}
            placeholder="Rua, Avenida, Travessa…"
            required
            value={value.street}
            onChange={(e) => update('street', e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[120px_1fr_120px]">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${prefix}-number`}>Número</Label>
          <Input
            id={`${prefix}-number`}
            placeholder="123"
            required
            value={value.number}
            onChange={(e) => update('number', e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${prefix}-neighborhood`}>Bairro</Label>
          <Input
            id={`${prefix}-neighborhood`}
            placeholder="Bairro"
            required
            value={value.neighborhood}
            onChange={(e) => update('neighborhood', e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${prefix}-state`}>UF</Label>
          <select
            id={`${prefix}-state`}
            required
            value={value.state}
            onChange={(e) => update('state', e.target.value)}
            className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 text-[14.5px] text-[var(--color-text-primary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
          >
            <option value="">UF</option>
            {UF_OPTIONS.map((uf) => (
              <option key={uf} value={uf}>{uf}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${prefix}-city`}>Cidade</Label>
        <Input
          id={`${prefix}-city`}
          placeholder="Cidade"
          required
          value={value.city}
          onChange={(e) => update('city', e.target.value)}
        />
      </div>
    </fieldset>
  );
}

export function isAddressComplete(a: AddressData): boolean {
  return Boolean(
    a.zip.replace(/\D/g, '').length === 8 &&
    a.street.trim() &&
    a.number.trim() &&
    a.neighborhood.trim() &&
    a.city.trim() &&
    a.state.trim(),
  );
}

export { EMPTY_ADDRESS };

function maskCep(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)}-${d.slice(5)}`;
}
