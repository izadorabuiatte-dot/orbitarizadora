# Planner astrológico personalizado

## O que a pessoa vai ver
1. Botão "Monte seu planner astrológico personalizado" (já trocado) leva a uma página de cadastro/entrada (e-mail e senha ou Google).
2. Depois de entrar, um mini formulário: nome, data, hora e cidade de nascimento (cidade com busca e sugestões).
3. Em seguida, o planner da semana ganha:
   - Um cartão "Seu mapa": signo solar, lua e ascendente.
   - Em cada dia: fase da lua, trânsitos principais do dia e os aspectos que eles fazem com o mapa da pessoa.
   - Uma dica diária escrita por IA, baseada no mapa + trânsitos daquele dia.
4. Tudo fica salvo na conta: abre igual em qualquer aparelho. Dá para editar os dados de nascimento depois.

## Etapas
1. Login (e-mail/senha + Google) e página de perfil com os dados de nascimento.
2. Cálculo do mapa (sol, lua, ascendente, planetas, casas) e das fases da lua com a Swiss Ephemeris, o mesmo motor de cálculo usado pelo astro.com (o astro.com não oferece conexão direta para outros sites). Vamos conferir alguns mapas lado a lado com o astro.com para garantir que batem.
3. Trânsitos e aspectos com o mapa natal, por dia da semana.
4. Dica diária com IA (gerada uma vez por dia por pessoa e guardada, para não gastar à toa).
5. Mover as tarefas do planner do navegador para a conta.

## Detalhes técnicos
- Tabela `profiles` (nome, data/hora nascimento, cidade, lat/lon, fuso) ligada ao usuário, com RLS por `auth.uid()`; tabela `daily_insights` (user_id, data, texto) e `events` para as tarefas.
- Cidades: geocodificação via Open-Meteo Geocoding (gratuita, retorna lat/lon e fuso).
- Astronomia: biblioteca `astronomy-engine` (posições planetárias, fase da lua); ascendente calculado a partir do tempo sideral local.
- IA: função de backend chamando o Lovable AI Gateway com o mapa + trânsitos do dia; resultado guardado em `daily_insights`.
- Plano Free tem uma cota pequena de IA por mês; acima disso precisa de créditos.
