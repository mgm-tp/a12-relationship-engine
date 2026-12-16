// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

/** @internal Collects every button name in the form's subheader/footer boxes, form-level and per-screen. */
export function disableableButtonNames(formModel: FormModel): ReadonlyArray<string> {
	const names = new Set<string>();

	collectDisableableButtonNames(formModel.content.subHeaderBox, names);
	collectDisableableButtonNames(formModel.content.footerBox, names);

	formModel.content.screens.forEach((screen) => {
		collectDisableableButtonNames(screen.subHeaderBox, names);
		collectDisableableButtonNames(screen.footerBox, names);
	});

	return Array.from(names);
}

function collectDisableableButtonNames(box: FormModel.HeaderFooterType | undefined, names: Set<string>): void {
	if (!box) {
		return;
	}

	[...(box.minorButtons?.button ?? []), ...(box.majorButtons?.button ?? [])].forEach((button) => {
		names.add(button.name);
	});
}
