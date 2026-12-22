# Simulador de Grade Semanal UNIFEI

Projeto estático organizado em pastas para facilitar manutenção, deploy no GitHub Pages e futuras expansões.

## Estrutura de pastas

```text
simulador-grade-unifei/
├── index.html
├── README.md
├── css/
│   └── styles.css
└── js/
    ├── theme.js          # Tema claro/escuro e detecção do sistema
    ├── schedule-data.js  # Dias, slots M1-N5 / T1-T5 / N1-N5 e pesos
    ├── storage.js        # Persistência temporária em sessionStorage
    ├── parser.js         # Validação SIGAA e leitura/parsing de CSV
    ├── exporter.js       # Exportação/importação CSV e JSON + bloqueio de grade vazia
    └── app.js            # Estado, modais, auto-encaixe por peso e renderização
```

## Como rodar localmente

Como é um site estático sem build step, basta abrir `index.html` ou servir a pasta com qualquer servidor HTTP local:

```bash
python3 -m http.server 8080
```

## Ideias futuras (Exportação / Compartilhamento)
- [ ] Exportar `.ics` (iCalendar) com recorrência semanal para Google Agenda / Apple Calendar
- [ ] Compartilhar grade via link (`#` na URL com estado comprimido)
- [ ] Exportar imagem / visualização limpa para impressão
