import { gql } from '@apollo/client'

export const AVAILABLE_YEARS = gql`
  query AvailableYears {
    availableYears
  }
`

export const AVAILABLE_MAKES = gql`
  query AvailableMakes($year: Int) {
    availableMakes(year: $year)
  }
`

export const AVAILABLE_MODELS = gql`
  query AvailableModels($year: Int!, $make: String!) {
    availableModels(year: $year, make: $make)
  }
`

export const AVAILABLE_TRIMS = gql`
  query AvailableTrims($year: Int!, $make: String!, $model: String!) {
    availableTrims(year: $year, make: $make, model: $model)
  }
`

export const VEHICLE_CONFIGURATION = gql`
  query VehicleConfiguration($id: ID!) {
    vehicleConfiguration(id: $id) {
      id
      make
      model
      trim
      year
      description
      features {
        id
        name
        label
        category
      }
      powertrain {
        engineFuelType
        engineHp
        transmissionType
        drivetrain
        engineIsElectric
      }
      body {
        bodyStyle
        doorCount
        seatCount
        segment
      }
      performance {
        topSpeedKmh
        acceleration0100Sec
        consumptionMixedL100km
        rangeKm
      }
    }
  }
`

export const LIST_VEHICLE_CONFIGURATIONS = gql`
  query ListVehicleConfigurations($input: ListVehicleConfigurationsInput) {
    listVehicleConfigurations(input: $input) {
      items {
        id
        make
        model
        trim
        year
      }
      totalCount
    }
  }
`
