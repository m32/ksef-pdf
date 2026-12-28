import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { Upo } from './types/upo-v4_2.types';
import { TDocumentDefinitions } from 'pdfmake/interfaces';
import { generateStyle } from '@shared/PDF-functions';
import { generateDokumentUPO } from './generators/UPO4_3/Dokumenty';
import { generateNaglowekUPO } from './generators/UPO4_3/Naglowek';
import { parseXML } from '@shared/XML-parser';
import { Position } from '@shared/enums/common.enum';
import i18n from 'i18next';
import { i18nReady } from './i18n/i18n-init';
import { AdditionalDataTypes } from './types/common.types';
import { generateWatermark } from '@shared/consts/watermark';
import { generateInfo } from '@shared/utils/generate-info';

import { render, PdfmakeHtmlRenderer } from 'pdfmake-html-renderer/server';
import { PdfmakeHtmlRendererProps } from 'pdfmake-html-renderer';

pdfMake.addVirtualFileSystem(pdfFonts);

export async function generateUPO(xml: unknown, formatType: 'blob', additionalData?: Pick<AdditionalDataTypes, 'watermark' | 'creator'>): Promise<Blob>;
export async function generateUPO(xml: unknown, formatType: 'base64', additionalData?: Pick<AdditionalDataTypes, 'watermark' | 'creator'>): Promise<string>;
export async function generateUPO(xml: unknown, formatType: 'html', additionalData?: Pick<AdditionalDataTypes, 'watermark' | 'creator'>): Promise<Blob>;
export async function generateUPO(
  xmlstring: unknown,
  formatType: FormatType = 'blob',
  additionalData?: Pick<AdditionalDataTypes, 'watermark' | 'creator'>
): Promise<FormatTypeResult> {
  const upo = xmlstring as Upo;

  await i18nReady;

  const docDefinition: TDocumentDefinitions = {
    info: generateInfo(additionalData?.creator),
    ...generateWatermark(additionalData?.watermark),
    content: [generateNaglowekUPO(upo.Potwierdzenie!), generateDokumentUPO(upo.Potwierdzenie!)],
    ...generateStyle(),
    pageSize: 'A4',
    pageOrientation: 'landscape',
    footer: function (currentPage: number, pageCount: number) {
      return {
        text: `${currentPage.toString()} ${i18n.t('invoice.footer.pagesTotal')} ${pageCount}`,
        alignment: Position.RIGHT,
        margin: [0, 0, 20, 0],
      };
    },
  };

  switch (formatType) {
    case 'html':
      {
        const htmlprops: PdfmakeHtmlRendererProps = {
          document: docDefinition,
          pageShadow: false,
          mode: 'natural',
        };
        const { body, head } = render(PdfmakeHtmlRenderer, { props: htmlprops });
        const result =
          '<!DOCTYPE html><html lang="pl">' +
          '<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
          '<title>UPO</title>' +
          head +
          '</head><body>' +
          body +
          '</body></html>';

        return new Blob([result], { type: 'text/html' });
      }
      break;
    case 'blob':
      return pdfMake.createPdf(docDefinition).getBlob();
      break;
    case 'base64':
    default:
      return pdfMake.createPdf(docDefinition).getBase64();
      break;
  }
}
type FormatType = 'blob' | 'base64' | 'html';
type FormatTypeResult = Blob | string;
