// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type Header } from "@com.mgmtp.a12.base/base-model-api/lib/main/header/index.js";

/** @internal */
export function getDocumentModelReference({ header }: { readonly header: Header }): string {
	const { reference } = header.modelReferences?.find((x) => x.modelType === "document") || {};
	if (reference === undefined) {
		throw new Error(`Could not find any document model reference in ${header.id}.`);
	}
	return reference;
}
