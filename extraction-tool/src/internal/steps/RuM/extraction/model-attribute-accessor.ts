// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ModelAttributeAccessor } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import { getHeader } from "./model-accessors/header-accessors.js";
import { hasBindingAnnotation } from "./model-accessors/type-guards.js";
import { LEGACY_BINDING_FORM_MODEL_VERSION } from "./versions.js";

export const extractionModelAttributeAccessor: ModelAttributeAccessor = {
	isTargetModel(model) {
		const header = getHeader(model);

		return header?.modelType === "form" && hasBindingAnnotation(header);
	},
	/** Checks whether model extraction ignores this model. */
	isIgnoredModel(_model) {
		return false;
	},
	getId(model) {
		return getHeader(model)?.id ?? "";
	},
	getVersion(model) {
		const header = getHeader(model);

		return hasBindingAnnotation(header)
			? LEGACY_BINDING_FORM_MODEL_VERSION
			: (header?.modelVersion ?? LEGACY_BINDING_FORM_MODEL_VERSION);
	},
	/** Sets model version marker for migration output. */
	setVersion(model, _version) {
		return model;
	}
};
