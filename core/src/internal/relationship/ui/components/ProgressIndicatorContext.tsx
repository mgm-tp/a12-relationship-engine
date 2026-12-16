// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as React from "react";

import { createContext, type Container, useContextSelector } from "@com.mgmtp.a12.widgets/widgets-core";

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export namespace ProgressIndicatorContextProvider {
	export interface Props extends Container, ProgressIndicatorContext.Type {}
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const ProgressIndicatorContextProvider: React.FC<ProgressIndicatorContextProvider.Props> = React.memo(
	function ProgressIndicatorContextProvider(props) {
		const { children, ...rest } = props;

		return <ProgressIndicatorContext.Provider value={rest}>{children}</ProgressIndicatorContext.Provider>;
	}
);

const ProgressIndicatorContext = createContext<ProgressIndicatorContext.Type>({});
ProgressIndicatorContext.displayName = "ProgressIndicatorContext";

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export namespace ProgressIndicatorContext {
	/**
	 * @deprecated Use the new architecture instead.
	 * @legacy
	 */
	export interface Type {
		/**
		 * Defines the key of the label used for the progress indicator
		 */
		readonly progressIndicatorLabelKey?: string;

		/**
		 * Defines the delay before a loading indicator appears
		 */
		readonly progressIndicatorDelay?: number;

		/**
		 * Disables that the progress indicator appears fast
		 */
		readonly progressIndicatorDisableFastAppear?: boolean;
	}
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export function useProgressIndicatorContext<T>(selector: (context: ProgressIndicatorContext.Type) => T) {
	return useContextSelector(ProgressIndicatorContext, selector);
}
