import { describe, expect, it } from 'vitest';

import { addressFromCep, type EditableAddress } from '@/lib/address';

/** Trocar o CEP troca o endereço (endereços fictícios). */
const saved: EditableAddress = {
  street: 'Rua das Flores',
  number: '120',
  complement: 'Sala 3',
  district: 'Centro',
  city: 'Campinas',
  state: 'SP',
};

describe('addressFromCep', () => {
  it('troca rua, bairro, cidade e UF pelos do CEP novo e limpa número e complemento', () => {
    expect(
      addressFromCep(saved, {
        street: 'Avenida Paulista',
        district: 'Bela Vista',
        city: 'São Paulo',
        state: 'SP',
      }),
    ).toEqual({
      street: 'Avenida Paulista',
      number: '',
      complement: '',
      district: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
    });
  });

  it('mantém número e complemento quando o CEP é da mesma rua', () => {
    const next = addressFromCep(saved, {
      street: 'Rua das Flores',
      district: 'Centro',
      city: 'Campinas',
      state: 'SP',
    });
    expect(next).toEqual(saved);
  });

  it('CEP de cidade inteira mantém rua e bairro digitados na mesma cidade', () => {
    const next = addressFromCep(saved, { street: '', district: '', city: 'campinas', state: 'SP' });
    expect(next.street).toBe('Rua das Flores');
    expect(next.district).toBe('Centro');
    expect(next.number).toBe('120');
  });

  it('CEP de cidade inteira em outra cidade apaga rua e bairro antigos', () => {
    const next = addressFromCep(saved, {
      street: '',
      district: '',
      city: 'Atibaia',
      state: 'SP',
    });
    expect(next).toEqual({
      street: '',
      number: '',
      complement: '',
      district: '',
      city: 'Atibaia',
      state: 'SP',
    });
  });

  it('preenche um endereço vazio', () => {
    const empty: EditableAddress = {
      street: '',
      number: '',
      complement: '',
      district: '',
      city: '',
      state: '',
    };
    expect(
      addressFromCep(empty, {
        street: 'Rua A',
        district: 'Bairro B',
        city: 'Cidade C',
        state: 'MG',
      }),
    ).toMatchObject({ street: 'Rua A', district: 'Bairro B', city: 'Cidade C', state: 'MG' });
  });
});
