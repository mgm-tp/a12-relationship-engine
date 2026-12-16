// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { LocalizedModelText } from "@com.mgmtp.a12.utils/utils-localization";

/**
 * @internal
 */
export function pickLocalizedText(labels: LocalizedModelText, language: string): string | undefined {
	const match = labels.find((l) => l.locale === language);

	return match?.text ?? labels[0]?.text;
}
