/**
 * Script para actualizar contraseñas de usuarios del seed con hashes bcrypt reales.
 * Ejecutar con: npx ts-node scripts/fix-passwords.ts
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log(' Actualizando contraseñas con hashes bcrypt reales...\n');

  // Usuarios a actualizar: email → nueva contraseña en texto plano
  const usuarios = [
    { email: 'juan.perez@example.com', password: 'password123', rol: 'usuario' },
    { email: 'ana.gomez@example.com',  password: 'password123', rol: 'usuario' },
  ];

  for (const u of usuarios) {
    const hash = await bcrypt.hash(u.password, 10);
    const updated = await prisma.usuario.updateMany({
      where: { email: u.email },
      data: { contrasena_hash: hash },
    });
    if (updated.count > 0) {
      console.log(`✅ ${u.email} → contraseña actualizada a "${u.password}"`);
    } else {
      console.log(`⚠️  ${u.email} → no encontrado en la BD`);
    }
  }

  // Crear o actualizar usuario admin real
  const adminEmail = 'admin@aneupi.com';
  const adminPassword = 'Admin123!';
  const adminHash = await bcrypt.hash(adminPassword, 10);

  const existingAdmin = await prisma.usuario.findUnique({ where: { email: adminEmail } });
  if (existingAdmin) {
    await prisma.usuario.update({
      where: { email: adminEmail },
      data: { contrasena_hash: adminHash, rol: 'admin' },
    });
    console.log(`✅ ${adminEmail} → contraseña actualizada a "${adminPassword}" (rol: admin)`);
  } else {
    await prisma.usuario.create({
      data: {
        nombre_completo: 'Administrador ANEUPI',
        email: adminEmail,
        contrasena_hash: adminHash,
        rol: 'admin',
      },
    });
    console.log(`✅ ${adminEmail} → creado con contraseña "${adminPassword}" (rol: admin)`);
  }

  console.log('\n📋 Resumen de credenciales:');
  console.log('─────────────────────────────────────────────');
  console.log('ROL USUARIO:');
  console.log('  Email:      juan.perez@example.com');
  console.log('  Contraseña: password123');
  console.log('  Email:      ana.gomez@example.com');
  console.log('  Contraseña: password123');
  console.log('');
  console.log('ROL ADMIN:');
  console.log('  Email:      admin@aneupi.com');
  console.log('  Contraseña: Admin123!');
  console.log('─────────────────────────────────────────────');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
