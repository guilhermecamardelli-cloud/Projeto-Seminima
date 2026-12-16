// Signs the Mac app ad hoc after packing (US-1102, decision 81). Without an Apple account the
// app cannot be signed for real, but on Apple chips an app whose signature no longer matches
// its files is closed at launch; an ad hoc signature matches them again.
import { execFileSync } from 'node:child_process';
import path from 'node:path';

/** @param {{ electronPlatformName: string, appOutDir: string, packager: { appInfo: { productFilename: string } } }} context */
export default function signAdHoc(context) {
  if (context.electronPlatformName !== 'darwin') return;
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  // Finder and iCloud attributes on the files make codesign refuse the app.
  execFileSync('xattr', ['-cr', app]);
  try {
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
  } catch (error) {
    // In a folder that iCloud keeps (like Documents) the attributes come back at once. The
    // installers people download are built in CI, where this must work.
    if (process.env['CI']) throw error;
    console.warn('Not signed ad hoc: build outside an iCloud folder to sign it.');
  }
}
