// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";
import { DocumentServiceFactory } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/facade.js";

const documentService = new DocumentServiceFactory().getDocumentService();

/**
 * @internal
 */
export const DocumentProcessors = {
	postLoad: (document: object, documentModel: DocumentModel): object => {
		return documentService.parseDates(document, documentModel);
	},
	preSave: (document: object, documentModel: DocumentModel): object => {
		return documentService.formatDates(document, documentModel);
	}
};
