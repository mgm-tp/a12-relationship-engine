// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type {
	DocumentJsonRpc2Request,
	RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../../../store/index.js";

export type SaveRequest = RelationshipJsonRpc2request | DocumentJsonRpc2Request;

export type DocRefPlaceholders = Record<string, string>;

export type SaveState =
	| { kind: "noop"; activityId: string }
	| {
			kind: "merge";
			activityId: string;
			parentActivityId: string;
			/** Full changelog changes excluding root CDM document, preserving the original sequence. */
			changes: readonly Changelog.Change[];
	  }
	| {
			kind: "persist";
			activityId: string;
			effectiveChanges: readonly Changelog.Change[];
			changelog: Changelog;
			parentActivityId?: string;
	  };
