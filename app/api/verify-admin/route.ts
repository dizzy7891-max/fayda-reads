import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { email, passcode } = await req.json();
    const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const adminPasscode = process.env.ADMIN_PASSCODE;

    const cleanEmail = email?.toLowerCase().trim();

    // 1. Si l'utilisateur saisit l'email de l'administrateur
    if (adminEmail && cleanEmail === adminEmail) {
      if (!passcode) {
        return NextResponse.json({ role: 'admin_needs_passcode' });
      }
      if (passcode === adminPasscode) {
        return NextResponse.json({ role: 'admin', authorized: true });
      }
      return NextResponse.json({ error: 'Code secret admin incorrect.' }, { status: 401 });
    }

    // 2. Sinon, c'est un condisciple contributeur
    if (cleanEmail && cleanEmail.includes('@')) {
      return NextResponse.json({ role: 'contributor', authorized: true });
    }

    return NextResponse.json({ error: 'Veuillez entrer une adresse e-mail valide.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Erreur de vérification.' }, { status: 500 });
  }
}
