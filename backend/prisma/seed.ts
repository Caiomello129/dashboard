import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const modules = [
  'dashboard',
  'users',
  'profile',
  'products',
  'websites',
  'creatives',
  'tasks',
  'finance',
  'refunds',
  'clients',
  'traffic',
  'time_clock',
  'goals',
  'comments',
  'settings',
  'activity_logs',
];

const fullAccess = {
  canView: true,
  canCreate: true,
  canEdit: true,
  canDelete: true,
};

const viewOnly = {
  canView: true,
  canCreate: false,
  canEdit: false,
  canDelete: false,
};

async function upsertRole(slug: string, name: string) {
  return prisma.role.upsert({
    where: { slug },
    update: { name },
    create: { slug, name },
  });
}

async function setPermission(roleId: string, module: string, access: typeof fullAccess) {
  return prisma.permission.upsert({
    where: { roleId_module: { roleId, module } },
    update: access,
    create: { roleId, module, ...access },
  });
}

async function upsertUser(data: {
  fullName: string;
  email: string;
  password: string;
  roleId: string;
  phone?: string;
  age?: number;
}) {
  const passwordHash = await bcrypt.hash(data.password, 10);

  return prisma.user.upsert({
    where: { email: data.email },
    update: {
      fullName: data.fullName,
      passwordHash,
      roleId: data.roleId,
      phone: data.phone,
      age: data.age,
      status: 'ACTIVE',
    },
    create: {
      fullName: data.fullName,
      email: data.email,
      passwordHash,
      roleId: data.roleId,
      phone: data.phone,
      age: data.age,
      status: 'ACTIVE',
    },
  });
}

async function main() {
  const ruanRole = await upsertRole('owner', 'Ruan - Operacao Geral');
  const caioRole = await upsertRole('sites_image', 'Caio - Sites e Criativos de Imagem');
  const matheusRole = await upsertRole('video_creatives', 'Matheus - Criativos de Video');

  for (const module of modules) {
    await setPermission(ruanRole.id, module, fullAccess);
  }

  for (const module of modules) {
    const access = ['dashboard', 'profile', 'products', 'websites', 'creatives', 'tasks'].includes(module)
      ? fullAccess
      : ['time_clock', 'comments'].includes(module)
        ? viewOnly
        : { canView: false, canCreate: false, canEdit: false, canDelete: false };

    await setPermission(caioRole.id, module, access);
  }

  for (const module of modules) {
    const access = ['dashboard', 'profile', 'creatives', 'tasks'].includes(module)
      ? fullAccess
      : ['time_clock', 'comments'].includes(module)
        ? viewOnly
        : { canView: false, canCreate: false, canEdit: false, canDelete: false };

    await setPermission(matheusRole.id, module, access);
  }

  const ruan = await upsertUser({
    fullName: 'Ruan Miguel Moraes',
    email: 'ruan@moduscreative.com',
    password: 'ruan123',
    roleId: ruanRole.id,
  });

  const caio = await upsertUser({
    fullName: 'Caio Henrique Melodinif',
    email: 'caio@moduscreative.com',
    password: 'caio123',
    roleId: caioRole.id,
  });

  const matheus = await upsertUser({
    fullName: 'Matheus Mendes',
    email: 'matheus@moduscreative.com',
    password: 'matheus123',
    roleId: matheusRole.id,
  });

  const product = await prisma.product.upsert({
    where: { id: 'seed-product-caldinhos' },
    update: {},
    create: {
      id: 'seed-product-caldinhos',
      name: '150 Receitas de Caldinhos Caseiros',
      niche: 'Culinaria',
      status: 'IN_PROGRESS',
      driveUrl: 'https://drive.google.com/pasta-exemplo',
      notionUrl: 'https://notion.so/pagina-exemplo',
    },
  });

  await prisma.creative.upsert({
    where: { id: 'seed-creative-image' },
    update: {},
    create: {
      id: 'seed-creative-image',
      title: 'Criativo feed - imagem',
      type: 'IMAGE',
      status: 'IN_PROGRESS',
      productId: product.id,
      responsibleId: caio.id,
      driveUrl: 'https://drive.google.com/criativos-imagem',
    },
  });

  await prisma.creative.upsert({
    where: { id: 'seed-creative-video' },
    update: {},
    create: {
      id: 'seed-creative-video',
      title: 'Criativo reels - video',
      type: 'VIDEO',
      status: 'TODO',
      productId: product.id,
      responsibleId: matheus.id,
      driveUrl: 'https://drive.google.com/criativos-video',
    },
  });

  await prisma.website.upsert({
    where: { id: 'seed-website-caldinhos' },
    update: {},
    create: {
      id: 'seed-website-caldinhos',
      title: 'Pagina de vendas - Caldinhos',
      status: 'REVIEW',
      productId: product.id,
      responsibleId: caio.id,
      url: 'https://exemplo.com/caldinhos',
      checkoutUrl: 'https://checkout.exemplo.com/caldinhos',
    },
  });

  await prisma.task.upsert({
    where: { id: 'seed-task-site-review' },
    update: {},
    create: {
      id: 'seed-task-site-review',
      title: 'Revisar pagina de vendas',
      status: 'IN_PROGRESS',
      productId: product.id,
      responsibleId: caio.id,
    },
  });

  await prisma.task.upsert({
    where: { id: 'seed-task-video' },
    update: {},
    create: {
      id: 'seed-task-video',
      title: 'Criar 3 videos de teste',
      status: 'TODO',
      productId: product.id,
      responsibleId: matheus.id,
    },
  });

  await prisma.task.upsert({
    where: { id: 'seed-task-traffic' },
    update: {},
    create: {
      id: 'seed-task-traffic',
      title: 'Subir campanha de validacao',
      status: 'TODO',
      productId: product.id,
      responsibleId: ruan.id,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log('Seed concluido.');
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
