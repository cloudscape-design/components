// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { createContext, useContext } from 'react';

interface ContainerHeaderContextProps {
  isInContainer: boolean;
  hasDivider: boolean;
}

const ContainerHeaderContext = createContext<ContainerHeaderContextProps>({
  isInContainer: false,
  hasDivider: false,
});
export const ContainerHeaderContextProvider = ({
  hasDivider,
  children,
}: {
  hasDivider: boolean;
  children?: React.ReactNode;
}) => {
  return (
    <ContainerHeaderContext.Provider value={{ isInContainer: true, hasDivider }}>
      {children}
    </ContainerHeaderContext.Provider>
  );
};
export const useContainerHeader = () => useContext(ContainerHeaderContext);
