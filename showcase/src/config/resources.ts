// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { cloneDeep } from "lodash-es";

import {
	initializeKeys,
	type LocalizationTree,
	type LocalizationTreeMap
} from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";

const enResourceTree = {
	application: {
		title: "Relationship Engine Showcase"
	},
	server: {
		connection: {
			failed: "Bad server connection!"
		}
	},
	warning: "Warning",
	showcase: {
		error: {
			server: {
				title: "Error",
				message: "Something went wrong!",
				link_validation: {
					description: "$message$"
				}
			}
		}
	}
};

const deResourceTree: LocalizationTree = {
	showcase: {
		error: {
			server: {
				title: "Fehler"
			}
		}
	}
};

export const SHOWCASE_RESOURCES: LocalizationTreeMap = { en: enResourceTree, de: deResourceTree };

const SHOWCASE_RESOURCE_KEYS = cloneDeep(enResourceTree);

initializeKeys(SHOWCASE_RESOURCE_KEYS);
