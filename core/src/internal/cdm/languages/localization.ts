// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm
 * @experimental
 */

import { type Localizable } from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";

import { de_DE } from "./de_DE.js";
import { en_US } from "./en_US.js";
import { RESOURCE_KEYS } from "./keys.js";

/** @internal */
export function descriptorAddEntityButton(entityLabel?: string): Localizable {
	const args = { entityLabel: { type: "plain" as const, value: entityLabel } };

	return {
		key: RESOURCE_KEYS.cdm.subActivity.addEntity,
		defaults: {
			en: en_US.cdm.subActivity.addEntity,
			de: de_DE.cdm.subActivity.addEntity
		},
		args
	};
}

/** @internal */
export function descriptorEditEntityButton(entityLabel?: string): Localizable {
	const args = { entityLabel: { type: "plain" as const, value: entityLabel } };

	return {
		key: RESOURCE_KEYS.cdm.subActivity.editEntity,
		defaults: {
			en: en_US.cdm.subActivity.editEntity,
			de: de_DE.cdm.subActivity.editEntity
		},
		args
	};
}

/** @internal */
export function descriptorOpenEntityButton(entityLabel?: string): Localizable {
	const args = { entityLabel: { type: "plain" as const, value: entityLabel } };

	return {
		key: RESOURCE_KEYS.cdm.subActivity.openEntity,
		defaults: {
			en: en_US.cdm.subActivity.openEntity,
			de: de_DE.cdm.subActivity.openEntity
		},
		args
	};
}

/** @internal */
export function descriptorVariantSelectionTitle(): Localizable {
	return {
		key: RESOURCE_KEYS.cdm.variant.selection.title,
		defaults: {
			en: en_US.cdm.variant.selection.title,
			de: de_DE.cdm.variant.selection.title
		}
	};
}
