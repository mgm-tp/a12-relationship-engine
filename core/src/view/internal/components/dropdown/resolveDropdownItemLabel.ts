// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { DocumentModel, EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { DocumentUtils } from "../../../../store/index.js";

/**
 * Resolves a dropdown item's display label from its loaded document, via the query model's
 * field path (see `ModelSelectors.resolveFieldPathByElementRef`).
 * @internal
 */
export function resolveDropdownItemLabel(
	document: object,
	modelPath: string | undefined,
	documentModel?: DocumentModel
): string {
	if (!modelPath) {
		return "";
	}

	const entityInstancePath: EntityInstancePath = ModelPath.fromString(modelPath).map(({ elementName }) => ({
		elementName,
		index: 0
	}));
	const value = DocumentUtils.getField(document, entityInstancePath, documentModel);

	if (typeof value === "string") {
		return value;
	}

	return String(value);
}
