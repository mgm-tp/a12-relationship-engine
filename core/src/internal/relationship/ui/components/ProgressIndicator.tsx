// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import React, { useContext } from "react";

import { addPrefix, ProgressIndicator as BaseProgressIndicator } from "@com.mgmtp.a12.widgets/widgets-core";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react/lib/main/index.js";

import { useProgressIndicatorContext } from "./ProgressIndicatorContext.js";

/** @internal */
export interface ProgressIndicatorProps {
	readonly variant: "transparent" | "bright";
	readonly height?: string | number;
}

/** @internal */
export function ProgressIndicator(props: ProgressIndicatorProps): React.ReactNode {
	const localizer = useContext(LocalizerContext).localizer;
	const progressIndicatorLabelKey = useProgressIndicatorContext((context) => context.progressIndicatorLabelKey);
	const progressIndicatorDelay = useProgressIndicatorContext((context) => context.progressIndicatorDelay);
	const progressIndicatorDisableFastAppear = useProgressIndicatorContext(
		(context) => context.progressIndicatorDisableFastAppear
	);

	const indicator = (
		<BaseProgressIndicator
			type="horizontal"
			outerOverlayVariant={props.variant}
			innerOverlayVariant={props.variant}
			label={progressIndicatorLabelKey ? localizer({ key: progressIndicatorLabelKey }) : undefined}
			fastAppear={!progressIndicatorDisableFastAppear}
			openingDelay={progressIndicatorDelay}
		/>
	);

	return props.height ? (
		<div style={{ height: props.height }} className={addPrefix(`-u-width-full`)}>
			{indicator}
		</div>
	) : (
		indicator
	);
}
