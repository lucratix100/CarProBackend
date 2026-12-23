import { test } from '@japa/runner'

test.group('chargement de sharp à la demande', () => {
  test('charge le vrai sharp et le garde en mémoire', async ({ assert }) => {
    const { loadSharp } = await import('#services/sharp_loader')
    const first = await loadSharp()
    assert.isFunction(first)
    assert.strictEqual(await loadSharp(), first)
  })

  test('un échec n’est pas gardé : le chargement suivant réessaie', async ({ assert }) => {
    const { createSharpLoader } = await import('#services/sharp_loader')
    let calls = 0
    const fake = (() => 'sharp') as unknown as Parameters<
      typeof createSharpLoader
    >[0] extends () => Promise<infer T>
      ? T
      : never
    const load = createSharpLoader(async () => {
      calls += 1
      if (calls === 1) throw new Error('libvips absent')
      return fake
    })
    await assert.rejects(() => load(), 'libvips absent')
    assert.strictEqual(await load(), fake)
    assert.strictEqual(await load(), fake)
    assert.equal(calls, 2)
  })

  test('les services d’images ne chargent plus sharp à l’import', async ({ assert }) => {
    const { readFile } = await import('node:fs/promises')
    for (const file of [
      'app/services/image_compress_service.ts',
      'app/services/identity_scan_service.ts',
      'app/services/document_ai_ocr_service.ts',
    ]) {
      const source = await readFile(file, 'utf8')
      assert.notMatch(source, /^import sharp from 'sharp'/m, file)
    }
  })

  test('une image est toujours réduite après le changement', async ({ assert }) => {
    const { mkdtemp, rm, writeFile } = await import('node:fs/promises')
    const { tmpdir } = await import('node:os')
    const { join } = await import('node:path')
    const { loadSharp } = await import('#services/sharp_loader')
    const { writeCompressedImage } = await import('#services/image_compress_service')

    const sharp = await loadSharp()
    const dir = await mkdtemp(join(tmpdir(), 'sharp-test-'))
    try {
      const source = join(dir, 'grande.png')
      const target = join(dir, 'reduite.jpg')
      await writeFile(
        source,
        await sharp({
          create: { width: 2400, height: 1600, channels: 3, background: '#8b7cf6' },
        })
          .png()
          .toBuffer()
      )
      await writeCompressedImage(source, target, {
        maxWidth: 1200,
        maxBytes: 200 * 1024,
        format: 'jpeg',
      })
      const meta = await sharp(target).metadata()
      assert.equal(meta.format, 'jpeg')
      assert.equal(meta.width, 1200)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
