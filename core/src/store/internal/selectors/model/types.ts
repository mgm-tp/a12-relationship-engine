// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DocumentModel, IGeneratedCodeAccessor } from "@com.mgmtp.a12.kernel/kernel-md-facade";

/**
 * Root document model of the form; returns `undefined` when not yet loaded.
 * @experimental
 */
export interface RootDocumentModel {
	readonly documentModel: DocumentModel;
	readonly validatorProvider: IGeneratedCodeAccessor;
}
