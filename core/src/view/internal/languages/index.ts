// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	type Localizable,
	type LocalizableArgs,
	type LocalizationTreeMap,
	localizableFromLocalizationTreeMap
} from "@com.mgmtp.a12.utils/utils-localization";

import { de_DE } from "./de_DE.js";
import { en_US } from "./en_US.js";

export { RESOURCE_KEYS } from "./keys.js";
export { pickLocalizedText } from "./pickLocalizedText.js";

/**
 * @internal
 */
export const DEFAULT_TRANSLATIONS: LocalizationTreeMap = { en: en_US, de: de_DE };

/**
 * @internal
 */
export function createLocalizable(key: string, args?: LocalizableArgs): Localizable {
	return localizableFromLocalizationTreeMap(key, DEFAULT_TRANSLATIONS, args);
}
