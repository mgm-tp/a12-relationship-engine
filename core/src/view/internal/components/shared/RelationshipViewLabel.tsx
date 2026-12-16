// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import { HiddenText, InputElements } from "@com.mgmtp.a12.widgets/widgets-core";

/** @internal */
export namespace RelationshipViewLabel {
	export interface Props {
		/** The resolved label of the relationship UI. */
		readonly label: string;
		/** Renders the label for screen readers only, see `RelationshipUiModel.Content.labelHidden`. */
		readonly hidden: boolean;
	}
}

/**
 * Renders the label above a Table List or Dual Pane, visible or for screen readers only.
 *
 * @internal
 */
export function RelationshipViewLabel({ label, hidden }: RelationshipViewLabel.Props): React.ReactNode {
	if (hidden) {
		return <HiddenText>{label}</HiddenText>;
	}

	return <InputElements.Label label={label} />;
}
