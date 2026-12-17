"""
Gera referencia-contalegal.json com o motor Python do ContaLegal (commit a7d02e9).

Rodar dentro de calculolegal/ do ContaLegal, com o cache original (sem rede):
    python gerar_referencia.py > referencia-contalegal.json
"""
import json, sys
from decimal import Decimal
from datetime import date
sys.path.insert(0, '.')
from engine.indices import Indice
from engine.calculo import ParametrosCalculo, ParametrosHonorarios, ParametrosMulta, calcular
from engine.calculo_cda_mt import ParametrosCdaMt, calcular_cda_mt
out = {}
r = calcular(ParametrosCalculo(valor_principal=Decimal("10000.00"), data_ini_correcao=date(2022,1,1), data_fim_correcao=date(2024,12,31), indice=Indice.IPCA_E))
out["cenario1"] = r.resumo()
r = calcular(ParametrosCalculo(valor_principal=Decimal("25000.00"), data_ini_correcao=date(2022,3,1), data_fim_correcao=date(2024,10,15), indice=Indice.IPCA_E, taxa_juros_am=Decimal("1"), data_ini_juros=date(2022,6,10), honorarios=ParametrosHonorarios(percentual=Decimal("10")), multa=ParametrosMulta(percentual=Decimal("10"), tipo="523"), despesas_adicionais=Decimal("350.5")))
out["cenario2"] = r.resumo()
r = calcular(ParametrosCalculo(valor_principal=Decimal("8000"), data_ini_correcao=date(2023,1,1), data_fim_correcao=date(2024,6,1), indice=Indice.IPCA_E, honorarios=ParametrosHonorarios(percentual=Decimal("15"), base="causa", valor_causa=Decimal("12000")), multa=ParametrosMulta(percentual=Decimal("10"), base="causa", valor_causa=Decimal("12000"))))
out["cenario3_causa"] = r.resumo()
for k,(ini,fim) in {"cda1":(date(2019,1,1),date(2026,6,1)), "cda2":(date(2022,7,1),date(2025,3,1)), "cda3":(date(2018,5,1),date(2020,12,1)), "cda4":(date(2024,5,1),date(2026,1,1))}.items():
    out[k] = calcular_cda_mt(ParametrosCdaMt(valor_cda=Decimal("15432.10"), data_inicio=ini, data_fim=fim)).resumo()
print(json.dumps(out, ensure_ascii=False, indent=1))
