// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { useSelector } from "react-redux";

import { DataServicesSelectors } from "@com.mgmtp.a12.dataservices/dataservices-access";

export function useMinSearchableTokenSize(): number | undefined {
	const minSearchableTokenSizeStr = useSelector(
		DataServicesSelectors.configurationByKey("mgmtp.a12.dataservices.query.simpleSearch.minSearchableTokenSize")
	);

	return React.useMemo(() => {
		if (minSearchableTokenSizeStr === undefined) {
			return undefined;
		}

		const minSearchableTokenSize = parseInt(minSearchableTokenSizeStr, 10);

		return isNaN(minSearchableTokenSize) ? undefined : minSearchableTokenSize;
	}, [minSearchableTokenSizeStr]);
}
