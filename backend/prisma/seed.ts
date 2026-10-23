/**
 * Seed do FlowGE.
 *
 * Popula o banco com dados de exemplo coerentes entre si: os números do
 * dashboard (contagens, progresso, atrasadas) batem exatamente com o que
 * aparece nas listas de tarefas, ocorrências e obras.
 *
 * Execução: npm run prisma:seed
 */
import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import type {
  Papel,
  Plano,
  Prioridade,
  PrioridadeOcorrencia,
  StatusEtapa,
  StatusOcorrencia,
  StatusObra,
  StatusTarefa,
} from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
})

/** Data com hora zerada, deslocada em dias a partir de hoje (UTC). */
function dia(offsetDias: number): Date {
  const data = new Date()
  data.setUTCHours(0, 0, 0, 0)
  data.setUTCDate(data.getUTCDate() + offsetDias)
  return data
}

/** Data com hora específica (para carimbos de criado_em). */
function momento(offsetDias: number, hora = 10): Date {
  const data = new Date()
  data.setUTCDate(data.getUTCDate() + offsetDias)
  data.setUTCHours(hora, 0, 0, 0)
  return data
}

const SENHA_PADRAO = 'Flowge@2024'
const SENHA_ADMIN = 'FlowGE@Admin2026'

interface UsuarioSeed {
  nome: string
  email: string
  profissao: string
  papel: Papel
  plano: Plano
}

const USUARIOS: UsuarioSeed[] = [
  {
    // Mantenedor do FlowGE: único papel com acesso à área de desenvolvimento.
    nome: 'Equipe FlowGE',
    email: 'dev@flowge.com.br',
    profissao: 'Engenharia de Software',
    papel: 'SUPERADMIN',
    plano: 'PRO',
  },
  {
    nome: 'Administrador FlowGE',
    email: 'admin@flowge.com.br',
    profissao: 'Administração do Sistema',
    papel: 'SUPERADMIN',
    plano: 'PRO',
  },
  {
    nome: 'Tibério Andrade',
    email: 'tiberio@flowge.com.br',
    profissao: 'Engenharia Civil',
    papel: 'ENGENHEIRO',
    plano: 'PRO',
  },
  {
    nome: 'Carlos Menezes',
    email: 'carlos@flowge.com.br',
    profissao: 'Engenharia Civil',
    papel: 'ENGENHEIRO',
    plano: 'FREE',
  },
  {
    nome: 'Marina Lopes',
    email: 'marina@flowge.com.br',
    profissao: 'Arquitetura',
    papel: 'ENGENHEIRO',
    plano: 'FREE',
  },
  {
    nome: 'Rafael Dias',
    email: 'rafael@flowge.com.br',
    profissao: 'Técnico em Edificação',
    papel: 'TECNICO',
    plano: 'FREE',
  },
  // Usuário de outro contexto: serve para comprovar o isolamento entre contas
  // (as obras dele não podem aparecer para o Tibério).
  {
    nome: 'Eduardo Prado',
    email: 'eduardo@outra-construtora.com.br',
    profissao: 'Engenharia Civil',
    papel: 'ENGENHEIRO',
    plano: 'FREE',
  },
]

interface ObraSeed {
  nome: string
  cliente: string
  endereco: string
  cidade: string
  uf: string
  descricao: string
  status: StatusObra
  inicio: number
  prazo: number
  orcamento: string
  executado: string
  membros: Array<{ email: string; funcao: string }>
  etapas: Array<{ nome: string; status: StatusEtapa; offset: number }>
}

const OBRAS: ObraSeed[] = [
  {
    nome: 'Residencial Tibério',
    cliente: 'Construtora Horizonte',
    endereco: 'Av. das Amoreiras, 1420',
    cidade: 'Campinas',
    uf: 'SP',
    descricao:
      'Edifício residencial de 12 pavimentos com 96 apartamentos, dois subsolos e área comum de lazer. Implantação com lajes mistas steel deck e fachada ventilada em cerâmica.',
    status: 'EM_ANDAMENTO',
    inicio: -168,
    prazo: 150,
    orcamento: '8500000.00',
    executado: '4250000.00',
    membros: [
      { email: 'carlos@flowge.com.br', funcao: 'Engenheiro estrutural' },
      { email: 'marina@flowge.com.br', funcao: 'Arquitetura e compatibilização' },
      { email: 'rafael@flowge.com.br', funcao: 'Construção civil' },
    ],
    etapas: [
      { nome: 'Fundação e estacas', status: 'CONCLUIDA', offset: -150 },
      { nome: 'Estrutura do térreo', status: 'CONCLUIDA', offset: -120 },
      { nome: 'Estrutura dos pavimentos 1 a 4', status: 'CONCLUIDA', offset: -80 },
      { nome: 'Estrutura dos pavimentos 5 a 8', status: 'CONCLUIDA', offset: -40 },
      { nome: 'Estrutura dos pavimentos 9 a 12', status: 'CONCLUIDA', offset: -12 },
      {
        nome: 'Laje do pavimento de cobertura e caixa d’água',
        status: 'EM_ANDAMENTO',
        offset: 18,
      },
      { nome: 'Fachadas e envelopes', status: 'PENDENTE', offset: 55 },
      { nome: 'Instalações elétricas e hidrossanitárias', status: 'PENDENTE', offset: 80 },
      { nome: 'Acabamentos internos', status: 'PENDENTE', offset: 110 },
      { nome: 'Paisagismo e entrega das chaves', status: 'PENDENTE', offset: 150 },
    ],
  },
  {
    nome: 'Galpão Logístico Norte',
    cliente: 'LogPar Distribuição',
    endereco: 'Rod. Anhanguera, km 118',
    cidade: 'Limeira',
    uf: 'SP',
    descricao:
      'Galpão industrial de 12.000 m² para centro de distribuição, com doca para 12 caminhões, pé-direito de 12 metros e cobertura metálica autoportante.',
    status: 'EM_ANDAMENTO',
    inicio: -96,
    prazo: 210,
    orcamento: '5200000.00',
    executado: '1800000.00',
    membros: [
      { email: 'carlos@flowge.com.br', funcao: 'Estrutura metálica' },
      { email: 'rafael@flowge.com.br', funcao: 'Construção civil' },
    ],
    etapas: [
      { nome: 'Terraplenagem e fundações', status: 'CONCLUIDA', offset: -80 },
      { nome: 'Estrutura metálica e fechamento', status: 'CONCLUIDA', offset: -40 },
      { nome: 'Piso industrial e pátio de manobra', status: 'CONCLUIDA', offset: -10 },
      { nome: 'Instalações elétricas e centro de dados', status: 'EM_ANDAMENTO', offset: 40 },
      { nome: 'Adequações e docas', status: 'PENDENTE', offset: 120 },
      { nome: 'Entrega e treinamento operacional', status: 'PENDENTE', offset: 210 },
    ],
  },
  {
    nome: 'Ponte Rio Claro',
    cliente: 'DER São Paulo',
    endereco: 'Margem do Rio Claro, s/n',
    cidade: 'Rio Claro',
    uf: 'SP',
    descricao:
      'Viaduto rodoviário de 320 metros sobre o Rio Claro, com 4 pilares e tabuleiro em concreto protendido. Projeto em fase de licenciamento e detalhamento executivo.',
    status: 'PLANEJAMENTO',
    inicio: 30,
    prazo: 420,
    orcamento: '12000000.00',
    executado: '320000.00',
    membros: [
      { email: 'carlos@flowge.com.br', funcao: 'Projeto estrutural' },
      { email: 'marina@flowge.com.br', funcao: 'Estudo de impacto ambiental' },
    ],
    etapas: [
      { nome: 'Licenciamento ambiental', status: 'PENDENTE', offset: 60 },
      { nome: 'Detalhamento executivo', status: 'PENDENTE', offset: 120 },
      { nome: 'Licitação de materiais', status: 'PENDENTE', offset: 180 },
      { nome: 'Implantação das estacas', status: 'PENDENTE', offset: 260 },
      { nome: 'Estrutura do tabuleiro', status: 'PENDENTE', offset: 400 },
    ],
  },
  {
    nome: 'Edifício Central',
    cliente: 'Prefeitura Municipal de Piracicaba',
    endereco: 'Av. dos Independentes, 900',
    cidade: 'Piracicaba',
    uf: 'SP',
    descricao:
      'Reforma e requalificação de edifício administrativo de 8 pavimentos: novas instalações, acessibilidade universal, estacionamento e modernização da fachada.',
    status: 'EM_ANDAMENTO',
    inicio: -60,
    prazo: 240,
    orcamento: '9700000.00',
    executado: '1100000.00',
    membros: [
      { email: 'marina@flowge.com.br', funcao: 'Projeto arquitetônico' },
      { email: 'rafael@flowge.com.br', funcao: 'Instalações prediais' },
      { email: 'carlos@flowge.com.br', funcao: 'Estrutura e contenção' },
    ],
    etapas: [
      { nome: 'Demolições e contenção', status: 'CONCLUIDA', offset: -45 },
      { nome: 'Contenção e fundações de reforço', status: 'CONCLUIDA', offset: -20 },
      { nome: 'Nova estrutura do térreo e mezzanino', status: 'EM_ANDAMENTO', offset: 25 },
      { nome: 'Instalações elétricas e climatização', status: 'PENDENTE', offset: 80 },
      { nome: 'Instalações hidrossanitárias', status: 'PENDENTE', offset: 120 },
      { nome: 'Acabamentos e revestimentos', status: 'PENDENTE', offset: 170 },
      { nome: 'Acessibilidade e sinalização', status: 'PENDENTE', offset: 200 },
      { nome: 'Entrega e desmobilização', status: 'PENDENTE', offset: 240 },
    ],
  },
  {
    nome: 'Reforma Sede Administrativa',
    cliente: 'Metalúrgica Pirassununga',
    endereco: 'Rua Industrial, 340',
    cidade: 'São Carlos',
    uf: 'SP',
    descricao:
      'Reforma da sede administrativa: recuperação dos escritórios, copa, sanitários e reconfiguração do anexo de almoxarifado.',
    status: 'EM_ANDAMENTO',
    inicio: -30,
    prazo: 90,
    orcamento: '750000.00',
    executado: '120000.00',
    membros: [],
    etapas: [
      { nome: 'Demolição dos anexos antigos', status: 'CONCLUIDA', offset: -20 },
      { nome: 'Nova alvenaria e forros', status: 'EM_ANDAMENTO', offset: 15 },
      { nome: 'Elétrica e lógica', status: 'PENDENTE', offset: 45 },
      { nome: 'Acabamentos finais', status: 'PENDENTE', offset: 90 },
    ],
  },
]

interface TarefaSeed {
  titulo: string
  descricao: string
  obra: string
  responsavel: string
  prioridade: Prioridade
  status: StatusTarefa
  prazo: number | null
  criada: number
}

const TAREFAS: TarefaSeed[] = [
  {
    titulo: 'Conferir projeto estrutural do 5º pavimento',
    descricao:
      'Revisar a prancha de armaduras do 5º pavimento, conferindo recobrimentos e ancoragens antes do lançamento do concreto.',
    obra: 'Residencial Tibério',
    responsavel: 'carlos@flowge.com.br',
    prioridade: 'ALTA',
    status: 'EM_ANDAMENTO',
    prazo: 2,
    criada: -6,
  },
  {
    titulo: 'Reprocessar concreto da laje do térreo',
    descricao:
      'A laje do térreo reprovou no ensaio de compressão. Refazer o concreto com novo traço e repetir a análise do core.',
    obra: 'Residencial Tibério',
    responsavel: 'tiberio@flowge.com.br',
    prioridade: 'ALTA',
    status: 'A_FAZER',
    prazo: -3,
    criada: -9,
  },
  {
    titulo: 'Atualizar planilha de medições da construtora',
    descricao:
      'Conferir e consolidar as medições de agosto e setembro no sistema da construtora Horizonte.',
    obra: 'Residencial Tibério',
    responsavel: 'marina@flowge.com.br',
    prioridade: 'MEDIA',
    status: 'A_FAZER',
    prazo: 0,
    criada: -4,
  },
  {
    titulo: 'Inspecionar formas da fundação do galpão',
    descricao:
      'Inspeção das formas de fundação já montadas antes da concretagem, com conferência de escoras e travamentos.',
    obra: 'Galpão Logístico Norte',
    responsavel: 'rafael@flowge.com.br',
    prioridade: 'MEDIA',
    status: 'A_FAZER',
    prazo: -1,
    criada: -5,
  },
  {
    titulo: 'Emitir ART do projeto da ponte',
    descricao:
      'Coletar as assinaturas e emitir a ART do projeto estrutural da Ponte Rio Claro para protocolo no órgão concedente.',
    obra: 'Ponte Rio Claro',
    responsavel: 'tiberio@flowge.com.br',
    prioridade: 'MEDIA',
    status: 'A_FAZER',
    prazo: 12,
    criada: -3,
  },
  {
    titulo: 'Definir layout das divisórias do 3º pavimento',
    descricao:
      'Ajustar o layout das divisórias do 3º pavimento conforme a revisão do projeto arquitetônico aprovado.',
    obra: 'Edifício Central',
    responsavel: 'marina@flowge.com.br',
    prioridade: 'BAIXA',
    status: 'CONCLUIDA',
    prazo: -5,
    criada: -12,
  },
  {
    titulo: 'Testar estanqueidade das janelas do térreo',
    descricao:
      'Executar o teste de estanqueidade das janelas já instaladas no térreo e registrar os resultados por ambiente.',
    obra: 'Edifício Central',
    responsavel: 'rafael@flowge.com.br',
    prioridade: 'MEDIA',
    status: 'EM_ANDAMENTO',
    prazo: 5,
    criada: -8,
  },
  {
    titulo: 'Conferir projeto de drenagem do galpão',
    descricao:
      'Conferir o projeto de drenagem pluvial do galpão antes da aprovação por parte da empresa de terraplenagem.',
    obra: 'Galpão Logístico Norte',
    responsavel: 'carlos@flowge.com.br',
    prioridade: 'ALTA',
    status: 'A_FAZER',
    prazo: -5,
    criada: -14,
  },
]

interface OcorrenciaSeed {
  titulo: string
  descricao: string
  local: string
  obra: string
  responsavel: string
  data: number
  prioridade: PrioridadeOcorrencia
  status: StatusOcorrencia
  criada: number
  /** Nomes das etapas da mesma obra impactadas pela ocorrência. */
  etapasAfetadas: string[]
}

const OCORRENCIAS: OcorrenciaSeed[] = [
  {
    titulo: 'Infiltração na parede do 4º andar',
    descricao:
      'Após a chuva de ontem apareceu uma mancha de infiltração na parede do 4º andar, bloco A, próximo à janela da sala. A água está entrando pela vedação da fachada.',
    local: '4º andar, bloco A',
    obra: 'Residencial Tibério',
    responsavel: 'carlos@flowge.com.br',
    data: -2,
    prioridade: 'ALTA',
    status: 'ABERTA',
    criada: -2,
    etapasAfetadas: ['Fachadas e envelopes', 'Acabamentos internos'],
  },
  {
    titulo: 'Faltou material de acabamento no almoxarifado',
    descricao:
      'O lote de porcelanato previsto para a área de serviço não chegou ao almoxarifado. Necessário acionar o fornecedor para reprogramar a entrega.',
    local: 'Almoxarifado da obra',
    obra: 'Galpão Logístico Norte',
    responsavel: 'rafael@flowge.com.br',
    data: -1,
    prioridade: 'MEDIA',
    status: 'EM_ANALISE',
    criada: -1,
    etapasAfetadas: ['Adequações e docas'],
  },
  {
    titulo: 'Vazamento na tubulação de incêndio',
    descricao:
      'Detectado vazamento na tubulação de incêndio da prumada principal, no subsolo. A equipe de manutenção já isolou o trecho e a gerência foi acionada.',
    local: 'Subsolo, prumada 02',
    obra: 'Edifício Central',
    responsavel: 'marina@flowge.com.br',
    data: -6,
    prioridade: 'URGENTE',
    status: 'RESOLVIDA',
    criada: -6,
    etapasAfetadas: ['Instalações hidrossanitárias'],
  },
]

async function main(): Promise<void> {
  console.log('[seed] limpando dados existentes...')
  // A ordem importa por causa das chaves estrangeiras.
  await prisma.comentario.deleteMany()
  await prisma.anexoCartao.deleteMany()
  await prisma.checklistItem.deleteMany()
  await prisma.checklist.deleteMany()
  await prisma.cartaoMembro.deleteMany()
  await prisma.cartaoEtiqueta.deleteMany()
  await prisma.etiqueta.deleteMany()
  await prisma.cartao.deleteMany()
  await prisma.coluna.deleteMany()
  await prisma.quadroMembro.deleteMany()
  await prisma.quadro.deleteMany()
  await prisma.ocorrenciaEtapa.deleteMany()
  await prisma.anexo.deleteMany()
  await prisma.atividade.deleteMany()
  await prisma.ocorrencia.deleteMany()
  await prisma.tarefa.deleteMany()
  await prisma.etapa.deleteMany()
  await prisma.lancamentoFinanceiro.deleteMany()
  await prisma.obraMembro.deleteMany()
  await prisma.obra.deleteMany()
  await prisma.usuario.deleteMany()

  console.log('[seed] criando usuários...')
  const senhaHash = await bcrypt.hash(SENHA_PADRAO, 10)
  const usuarioPorEmail = new Map<string, { id: string; nome: string }>()

  for (const usuario of USUARIOS) {
    const criado = await prisma.usuario.create({
      data: {
        nome: usuario.nome,
        email: usuario.email,
        senha_hash: senhaHash,
        profissao: usuario.profissao,
        papel: usuario.papel,
        plano: usuario.plano,
        criado_em: momento(-30, 9),
      },
    })
    usuarioPorEmail.set(usuario.email, { id: criado.id, nome: criado.nome })
    console.log(`  - ${criado.nome} <${criado.email}>`)
  }

  await prisma.usuario.update({
    where: { email: 'admin@flowge.com.br' },
    data: { senha_hash: await bcrypt.hash(SENHA_ADMIN, 10) },
  })

  const tiberio = usuarioPorEmail.get('tiberio@flowge.com.br')!
  const eduardo = usuarioPorEmail.get('eduardo@outra-construtora.com.br')!

  console.log('[seed] criando obras, membros e etapas...')
  const obraPorNome = new Map<string, string>()
  /** Nome das etapas por obra, para vincular as ocorrências depois. */
  const etapaIdPorObraENome = new Map<string, string>()

  for (const [indice, obraSeed] of OBRAS.entries()) {
    // A última obra pertence ao Eduardo (usuário de outro contexto).
    const dono = obraSeed.nome === 'Reforma Sede Administrativa' ? eduardo : tiberio

    const obra = await prisma.obra.create({
      data: {
        nome: obraSeed.nome,
        cliente: obraSeed.cliente,
        endereco: obraSeed.endereco,
        cidade: obraSeed.cidade,
        uf: obraSeed.uf,
        descricao: obraSeed.descricao,
        status: obraSeed.status,
        data_inicio: dia(obraSeed.inicio),
        prazo_final: dia(obraSeed.prazo),
        orcamento: obraSeed.orcamento,
        valor_executado: obraSeed.executado,
        dono_id: dono.id,
        criado_em: momento(-30 + indice, 9),
      },
    })
    obraPorNome.set(obra.nome, obra.id)

    // O dono também participa da equipe da própria obra.
    await prisma.obraMembro.create({
      data: { obra_id: obra.id, usuario_id: dono.id, funcao: 'Engenheiro responsável' },
    })

    for (const membro of obraSeed.membros) {
      const usuario = usuarioPorEmail.get(membro.email)
      if (!usuario) continue
      await prisma.obraMembro.create({
        data: { obra_id: obra.id, usuario_id: usuario.id, funcao: membro.funcao },
      })
    }

    for (const [ordem, etapaSeed] of obraSeed.etapas.entries()) {
      const etapa = await prisma.etapa.create({
        data: {
          obra_id: obra.id,
          nome: etapaSeed.nome,
          ordem: ordem + 1,
          data_prevista: dia(etapaSeed.offset),
          status: etapaSeed.status,
          criado_em: momento(-30 + ordem, 9),
        },
      })
      etapaIdPorObraENome.set(`${obra.nome}::${etapaSeed.nome}`, etapa.id)
    }

    const concluidas = obraSeed.etapas.filter((e) => e.status === 'CONCLUIDA').length
    console.log(
      `  - ${obra.nome} (${obra.cidade}/${obra.uf}) ${obra.status} | ` +
        `${concluidas}/${obraSeed.etapas.length} etapas concluídas`,
    )
  }

  console.log('[seed] criando tarefas...')
  for (const tarefaSeed of TAREFAS) {
    const responsavel = usuarioPorEmail.get(tarefaSeed.responsavel)!
    const obraId = obraPorNome.get(tarefaSeed.obra)!
    const criadoEm = momento(tarefaSeed.criada, 9)

    const tarefa = await prisma.tarefa.create({
      data: {
        obra_id: obraId,
        titulo: tarefaSeed.titulo,
        descricao: tarefaSeed.descricao,
        responsavel_id: responsavel.id,
        prioridade: tarefaSeed.prioridade,
        status: tarefaSeed.status,
        prazo: tarefaSeed.prazo === null ? null : dia(tarefaSeed.prazo),
        criado_em: criadoEm,
      },
    })

    await prisma.atividade.create({
      data: {
        obra_id: obraId,
        usuario_id: responsavel.id,
        descricao: `criou a tarefa "${tarefa.titulo}"`,
        criado_em: criadoEm,
      },
    })

    const atrasada = Boolean(
      tarefa.prazo && tarefa.status !== 'CONCLUIDA' && tarefa.prazo < dia(0),
    )
    console.log(
      `  - ${tarefa.titulo} [${tarefa.status}] ${tarefa.prioridade}` +
        `${atrasada ? ' (atrasada)' : ''}`,
    )
  }

  console.log('[seed] criando ocorrências e etapas afetadas...')
  for (const ocorrenciaSeed of OCORRENCIAS) {
    const responsavel = usuarioPorEmail.get(ocorrenciaSeed.responsavel)!
    const obraId = obraPorNome.get(ocorrenciaSeed.obra)!
    const criadoEm = momento(ocorrenciaSeed.criada, 14)

    const ocorrencia = await prisma.ocorrencia.create({
      data: {
        obra_id: obraId,
        titulo: ocorrenciaSeed.titulo,
        descricao: ocorrenciaSeed.descricao,
        local: ocorrenciaSeed.local,
        responsavel_id: responsavel.id,
        data: dia(ocorrenciaSeed.data),
        prioridade: ocorrenciaSeed.prioridade,
        status: ocorrenciaSeed.status,
        criado_em: criadoEm,
      },
    })

    for (const nomeEtapa of ocorrenciaSeed.etapasAfetadas) {
      const etapaId = etapaIdPorObraENome.get(`${ocorrenciaSeed.obra}::${nomeEtapa}`)
      if (!etapaId) continue
      await prisma.ocorrenciaEtapa.create({
        data: { ocorrencia_id: ocorrencia.id, etapa_id: etapaId, criado_em: criadoEm },
      })
    }

    await prisma.atividade.create({
      data: {
        obra_id: obraId,
        usuario_id: responsavel.id,
        descricao: `registrou a ocorrência "${ocorrencia.titulo}"`,
        criado_em: criadoEm,
      },
    })

    console.log(`  - ${ocorrencia.titulo} [${ocorrencia.status}] ${ocorrencia.prioridade}`)
  }

  console.log('[seed] criando atividades adicionais...')
  const atividadesExtras: Array<{
    obra: string
    email: string
    descricao: string
    criado: number
  }> = [
    {
      obra: 'Residencial Tibério',
      email: 'carlos@flowge.com.br',
      descricao: 'concluiu a etapa "Estrutura dos pavimentos 9 a 12"',
      criado: -12,
    },
    {
      obra: 'Edifício Central',
      email: 'marina@flowge.com.br',
      descricao: 'atualizou o prazo da etapa "Nova estrutura do térreo e mezzanino"',
      criado: -18,
    },
    {
      obra: 'Galpão Logístico Norte',
      email: 'rafael@flowge.com.br',
      descricao: 'adicionou um membro à equipe da obra',
      criado: -25,
    },
    {
      obra: 'Residencial Tibério',
      email: 'tiberio@flowge.com.br',
      descricao: 'atualizou a descrição da obra',
      criado: -31,
    },
  ]

  for (const atividade of atividadesExtras) {
    const usuario = usuarioPorEmail.get(atividade.email)!
    await prisma.atividade.create({
      data: {
        obra_id: obraPorNome.get(atividade.obra)!,
        usuario_id: usuario.id,
        descricao: atividade.descricao,
        criado_em: momento(atividade.criado, 16),
      },
    })
  }

  const [usuarios, obras, etapas, tarefas, ocorrencias, ocorrenciaEtapas, atividades] =
    await Promise.all([
      prisma.usuario.count(),
      prisma.obra.count(),
      prisma.etapa.count(),
      prisma.tarefa.count(),
      prisma.ocorrencia.count(),
      prisma.ocorrenciaEtapa.count(),
      prisma.atividade.count(),
    ])

  console.log('[seed] criando quadro de demonstração...')
  await criarQuadroDemo(tiberio.id, usuarioPorEmail)

  console.log('[seed] concluído:')
  console.log(`  usuários: ${usuarios} | obras: ${obras} | etapas: ${etapas}`)
  console.log(
    `  tarefas: ${tarefas} | ocorrências: ${ocorrencias} | vínculos ocorrência-etapa: ${ocorrenciaEtapas}`,
  )
  console.log(`  atividades: ${atividades}`)
  console.log(`\n  Login de exemplo: tiberio@flowge.com.br / ${SENHA_PADRAO}`)
  console.log(`  Administrador: admin@flowge.com.br / ${SENHA_ADMIN}`)
}

/** Cria um quadro de demonstração completo para o usuário de exemplo. */
async function criarQuadroDemo(
  donoId: string,
  usuarioPorEmail: Map<string, { id: string; nome: string }>,
): Promise<void> {
  const quadro = await prisma.quadro.create({
    data: {
      nome: 'Obra Residencial Tibério',
      fundo: 'azul-1',
      dono_id: donoId,
      membros: {
        create: [
          { usuario_id: donoId, papel: 'ADMIN' },
          ...['carlos@flowge.com.br', 'marina@flowge.com.br', 'rafael@flowge.com.br'].map((email) => ({
            usuario_id: usuarioPorEmail.get(email)!.id,
            papel: 'MEMBRO' as const,
          })),
        ],
      },
    },
  })

  const colunasSeed = ['Backlog', 'Em andamento', 'Feito', 'Testes', 'Entregues']
  const colunas = []
  for (const [i, titulo] of colunasSeed.entries()) {
    colunas.push(
      await prisma.coluna.create({
        data: { quadro_id: quadro.id, titulo, posicao: 65536 * (i + 1) },
      }),
    )
  }

  const etiquetasSeed: Array<{ nome: string; cor: 'VERDE' | 'AMARELO' | 'LARANJA' | 'VERMELHO' | 'ROXO' | 'AZUL' | 'LIMA' | 'ROSA' | 'CEU' | 'CINZA' }> = [
    { nome: 'Estrutura', cor: 'AZUL' },
    { nome: 'Elétrica', cor: 'AMARELO' },
    { nome: 'Hidrossanitária', cor: 'CEU' },
    { nome: 'Acabamento', cor: 'VERDE' },
    { nome: 'Urgente', cor: 'VERMELHO' },
  ]
  const etiquetas = []
  for (const e of etiquetasSeed) {
    etiquetas.push(await prisma.etiqueta.create({ data: { quadro_id: quadro.id, ...e } }))
  }

  const cartoesSeed: Array<{
    titulo: string
    descricao?: string
    coluna: number
    etiquetas: number[]
    membros: string[]
    dataEntrega?: number
    concluido?: boolean
    checklist?: string[]
  }> = [
    {
      titulo: 'Conferir projeto estrutural do 5º pavimento',
      descricao: 'Revisar prancha de armaduras antes da concretagem.',
      coluna: 0,
      etiquetas: [0],
      membros: ['carlos@flowge.com.br'],
      dataEntrega: 3,
      checklist: ['Baixar pranchas atualizadas', 'Conferir recobrimentos', 'Validar ancoragens'],
    },
    {
      titulo: 'Reprocessar concreto da laje do térreo',
      descricao: 'Laje reprovou no ensaio de compressão; refazer com novo traço.',
      coluna: 0,
      etiquetas: [0, 4],
      membros: ['tiberio@flowge.com.br', 'rafael@flowge.com.br'],
      dataEntrega: -2,
    },
    {
      titulo: 'Atualizar planilha de medições',
      coluna: 0,
      etiquetas: [],
      membros: ['marina@flowge.com.br'],
    },
    {
      titulo: 'Inspecionar formas da fundação do galpão',
      descricao: 'Inspeção antes da concretagem, com conferência de escoras.',
      coluna: 1,
      etiquetas: [0],
      membros: ['rafael@flowge.com.br'],
      dataEntrega: 1,
      checklist: ['Conferir escoras', 'Conferir travamentos', 'Registrar fotos'],
    },
    {
      titulo: 'Passagem de eletrodutos do 3º pavimento',
      coluna: 1,
      etiquetas: [1],
      membros: ['marina@flowge.com.br'],
      dataEntrega: 5,
    },
    {
      titulo: 'Testar estanqueidade das janelas do térreo',
      coluna: 1,
      etiquetas: [2],
      membros: ['rafael@flowge.com.br'],
      dataEntrega: 8,
    },
    {
      titulo: 'Definir layout das divisórias do 3º pavimento',
      coluna: 2,
      etiquetas: [3],
      membros: ['marina@flowge.com.br'],
      concluido: true,
    },
    {
      titulo: 'Emitir ART do projeto da ponte',
      coluna: 2,
      etiquetas: [4],
      membros: ['tiberio@flowge.com.br'],
      concluido: true,
      dataEntrega: -1,
    },
    {
      titulo: 'Conferir projeto de drenagem do galpão',
      coluna: 3,
      etiquetas: [2],
      membros: ['carlos@flowge.com.br'],
      dataEntrega: 2,
    },
    {
      titulo: 'Vistoria final da alvenaria',
      coluna: 4,
      etiquetas: [3],
      membros: ['rafael@flowge.com.br', 'tiberio@flowge.com.br'],
      concluido: true,
    },
  ]

  for (const [i, c] of cartoesSeed.entries()) {
    const cartao = await prisma.cartao.create({
      data: {
        coluna_id: colunas[c.coluna].id,
        titulo: c.titulo,
        descricao: c.descricao ?? null,
        posicao: 65536 * (i + 1),
        data_entrega: c.dataEntrega !== undefined ? dia(c.dataEntrega) : null,
        concluido: c.concluido ?? false,
        criado_por_id: donoId,
        etiquetas: {
          create: c.etiquetas.map((ei) => ({ etiqueta_id: etiquetas[ei].id })),
        },
        membros: {
          create: c.membros.map((email) => ({ usuario_id: usuarioPorEmail.get(email)!.id })),
        },
      },
    })

    if (c.checklist) {
      const checklist = await prisma.checklist.create({
        data: { cartao_id: cartao.id, titulo: 'Checklist', posicao: 65536 },
      })
      for (const [j, texto] of c.checklist.entries()) {
        await prisma.checklistItem.create({
          data: {
            checklist_id: checklist.id,
            texto,
            concluido: j === 0,
            posicao: 65536 * (j + 1),
          },
        })
      }
    }
  }

  console.log(`  - ${quadro.nome} (${colunasSeed.length} listas, ${cartoesSeed.length} cartões, ${etiquetas.length} etiquetas)`)
}

main()
  .catch((erro) => {
    console.error('[seed] falha:', erro)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
