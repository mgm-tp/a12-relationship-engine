// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

const LINKDOC_DOC_REF_SUFFIX = "____link_doc";

/** @internal */
export function generateLinkDocDocRef(linkId: string): string {
	return `${linkId}${LINKDOC_DOC_REF_SUFFIX}`;
}
