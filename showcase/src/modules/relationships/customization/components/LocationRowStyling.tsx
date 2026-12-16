// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { useCallback } from "react";

import type { JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

/** `JSONDocument` group content is index-signature-typed, so nested reads need a narrow cast. */
type AddressRow = { readonly address?: { readonly hasAdditionalAttributes?: boolean } };

/** Highlights `Location` rows whose own `Address-document` sets `address.hasAdditionalAttributes`. */
export function useLocationRowStyling(): RowStyleGetter<JSONDocument> {
	return useCallback<RowStyleGetter<JSONDocument>>(({ row }) => {
		const hasAdditionalAttributes = (row as AddressRow).address?.hasAdditionalAttributes === true;

		if (hasAdditionalAttributes) {
			return { style: { backgroundColor: "cyan" }, interactive: false };
		}

		return {};
	}, []);
}
